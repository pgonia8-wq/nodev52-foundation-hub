CREATE TABLE public.subject_enrollments (student_id uuid NOT NULL REFERENCES public.student_profiles(id),subject_stable_key text NOT NULL,selected_by uuid NOT NULL,selected_at timestamptz NOT NULL DEFAULT now(),PRIMARY KEY(student_id,subject_stable_key));
GRANT SELECT ON public.subject_enrollments TO authenticated;
GRANT ALL ON public.subject_enrollments TO service_role;
ALTER TABLE public.subject_enrollments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Student or active guardian reads selections" ON public.subject_enrollments FOR SELECT TO authenticated USING(public.can_access_student(student_id,auth.uid()));
ALTER TABLE public.subject_aliases ADD COLUMN IF NOT EXISTS origin text NOT NULL DEFAULT 'editorial_translation';
ALTER TABLE public.subject_aliases ADD COLUMN IF NOT EXISTS version integer NOT NULL DEFAULT 1;
CREATE UNIQUE INDEX IF NOT EXISTS subject_alias_locale_unique ON public.subject_aliases(subject_stable_key,country,locale);
CREATE OR REPLACE FUNCTION public.select_student_subject(_student uuid,_subject text,_selected boolean) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE sl public.edu_level; tl public.edu_level;
BEGIN
 IF auth.uid() IS NULL OR NOT public.can_access_student(_student,auth.uid()) THEN RAISE EXCEPTION 'No autorizado'; END IF;
 SELECT level INTO sl FROM public.student_profiles WHERE id=_student FOR UPDATE;
 IF _selected THEN
  SELECT level INTO tl FROM public.subjects WHERE stable_key=_subject AND status='published' ORDER BY version DESC LIMIT 1;
  IF tl IS NULL OR sl IS DISTINCT FROM tl THEN RAISE EXCEPTION 'Materia no publicada o fuera del nivel educativo'; END IF;
  INSERT INTO public.subject_enrollments(student_id,subject_stable_key,selected_by) VALUES(_student,_subject,auth.uid()) ON CONFLICT DO NOTHING;
 ELSE
  DELETE FROM public.subject_enrollments WHERE student_id=_student AND subject_stable_key=_subject;
 END IF;
 PERFORM public.audit('subject_selection',_student::text,json_build_object('subject',_subject,'selected',_selected)::text);
END $$;
REVOKE ALL ON FUNCTION public.select_student_subject(uuid,text,boolean) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.select_student_subject(uuid,text,boolean) TO authenticated;
CREATE OR REPLACE FUNCTION public.require_academic_editor() RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF auth.uid() IS NULL OR NOT (public.has_role(auth.uid(),'owner') OR public.has_role(auth.uid(),'employee')) THEN RAISE EXCEPTION 'Acceso editorial denegado'; END IF;
 IF coalesce(auth.jwt()->>'aal','') <> 'aal2' THEN RAISE EXCEPTION 'Verifica tu cuenta con MFA antes de editar'; END IF;
END $$;
REVOKE ALL ON FUNCTION public.require_academic_editor() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.require_academic_editor() TO authenticated;
CREATE OR REPLACE FUNCTION public.academic_transition(_id uuid,_status public.editorial_status,_note text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE s public.subjects;
BEGIN
 PERFORM public.require_academic_editor();
 IF length(trim(_note))<3 THEN RAISE EXCEPTION 'Indica el motivo'; END IF;
 SELECT * INTO s FROM public.subjects WHERE id=_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Materia no encontrada'; END IF;
 PERFORM pg_advisory_xact_lock(hashtext(s.stable_key));
 IF _status='published' THEN UPDATE public.subjects SET status='retired' WHERE stable_key=s.stable_key AND status='published' AND id<>_id; END IF;
 UPDATE public.subjects SET status=_status WHERE id=_id;
 UPDATE public.editorial_events SET note=_note WHERE entity='subjects' AND entity_id=_id AND actor_id=auth.uid() AND created_at=now();
 PERFORM public.audit('academic_transition',_id::text,_note);
END $$;
REVOKE ALL ON FUNCTION public.academic_transition(uuid,public.editorial_status,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.academic_transition(uuid,public.editorial_status,text) TO authenticated;
CREATE OR REPLACE FUNCTION public.academic_new_version(_id uuid,_name text,_note text) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE s public.subjects; nid uuid; nv integer; u record; uid uuid;
BEGIN
 PERFORM public.require_academic_editor();
 IF length(trim(_name))<2 OR length(trim(_note))<3 THEN RAISE EXCEPTION 'Nombre y motivo requeridos'; END IF;
 SELECT * INTO s FROM public.subjects WHERE id=_id;
 IF NOT FOUND THEN RAISE EXCEPTION 'Materia no encontrada'; END IF;
 PERFORM pg_advisory_xact_lock(hashtext(s.stable_key));
 SELECT coalesce(max(version),0)+1 INTO nv FROM public.subjects WHERE stable_key=s.stable_key;
 INSERT INTO public.subjects(stable_key,version,package_id,program_id,level,grade,name,status,practice_mode) VALUES(s.stable_key,nv,s.package_id,s.program_id,s.level,s.grade,trim(_name),'draft',s.practice_mode) RETURNING id INTO nid;
 INSERT INTO public.competencies(subject_id,stable_key,description) SELECT nid,stable_key,description FROM public.competencies WHERE subject_id=_id;
 FOR u IN SELECT * FROM public.subject_units WHERE subject_id=_id LOOP
  INSERT INTO public.subject_units(subject_id,position,name) VALUES(nid,u.position,u.name) RETURNING id INTO uid;
  INSERT INTO public.learning_objectives(unit_id,competency_id,description) SELECT uid,nc.id,o.description FROM public.learning_objectives o LEFT JOIN public.competencies oc ON oc.id=o.competency_id LEFT JOIN public.competencies nc ON nc.subject_id=nid AND nc.stable_key=oc.stable_key WHERE o.unit_id=u.id;
 END LOOP;
 INSERT INTO public.subject_source_references(subject_id,source_id,country) SELECT nid,source_id,country FROM public.subject_source_references WHERE subject_id=_id;
 INSERT INTO public.subject_prerequisites(subject_id,requires_subject_id) SELECT nid,requires_subject_id FROM public.subject_prerequisites WHERE subject_id=_id;
 INSERT INTO public.subject_scope_config(subject_id,requires_warning,warning_text,modalities,external_practice_competencies,supervision_requirements,review_status,updated_by) SELECT nid,requires_warning,warning_text,modalities,external_practice_competencies,supervision_requirements,review_status,auth.uid() FROM public.subject_scope_config WHERE subject_id=_id;
 INSERT INTO public.editorial_events(entity,entity_id,to_status,actor_id,note) VALUES('subjects',nid,'draft',auth.uid(),_note||' [origen '||_id||']');
 PERFORM public.audit('academic_new_version',nid::text,_note);
 RETURN nid;
END $$;
REVOKE ALL ON FUNCTION public.academic_new_version(uuid,text,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.academic_new_version(uuid,text,text) TO authenticated;
CREATE OR REPLACE FUNCTION public.academic_save_source(_id uuid,_title text,_url text,_publisher text,_license text,_country text,_retrieved date,_reviewed date) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE nid uuid;
BEGIN
 PERFORM public.require_academic_editor();
 IF length(trim(_title))<2 OR length(trim(_license))<2 OR _retrieved IS NULL THEN RAISE EXCEPTION 'Título, licencia y fecha requeridos'; END IF;
 IF _url IS NOT NULL AND _url !~ '^https?://' THEN RAISE EXCEPTION 'URL inválida'; END IF;
 IF _country IS NOT NULL AND _country NOT IN ('AR','CL','BR','CO','SV','MX') THEN RAISE EXCEPTION 'País inválido'; END IF;
 IF _id IS NULL THEN INSERT INTO public.content_sources(title,url,publisher,license,country,retrieved_at,reviewed_at,is_official) VALUES(trim(_title),_url,_publisher,_license,_country,_retrieved,_reviewed,false) RETURNING id INTO nid;
 ELSE
  IF EXISTS(SELECT 1 FROM public.subject_source_references r WHERE r.source_id=_id AND r.country IS NOT NULL AND r.country IS DISTINCT FROM _country) THEN RAISE EXCEPTION 'El país contradice referencias existentes'; END IF;
  UPDATE public.content_sources SET title=trim(_title),url=_url,publisher=_publisher,license=_license,country=_country,retrieved_at=_retrieved,reviewed_at=_reviewed WHERE id=_id RETURNING id INTO nid;
  IF nid IS NULL THEN RAISE EXCEPTION 'Fuente no encontrada'; END IF;
 END IF;
 PERFORM public.audit('academic_source',nid::text,json_build_object('title',_title,'country',_country,'license',_license)::text);
 RETURN nid;
END $$;
REVOKE ALL ON FUNCTION public.academic_save_source(uuid,text,text,text,text,text,date,date) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.academic_save_source(uuid,text,text,text,text,text,date,date) TO authenticated;
CREATE OR REPLACE FUNCTION public.academic_link_source(_subject uuid,_source uuid,_country text,_linked boolean) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 PERFORM public.require_academic_editor();
 IF _linked THEN INSERT INTO public.subject_source_references(subject_id,source_id,country) VALUES(_subject,_source,_country) ON CONFLICT DO NOTHING;
 ELSE DELETE FROM public.subject_source_references WHERE subject_id=_subject AND source_id=_source AND country IS NOT DISTINCT FROM _country; END IF;
 PERFORM public.audit('academic_source_link',_subject::text,json_build_object('source',_source,'country',_country,'linked',_linked)::text);
END $$;
REVOKE ALL ON FUNCTION public.academic_link_source(uuid,uuid,text,boolean) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.academic_link_source(uuid,uuid,text,boolean) TO authenticated;
CREATE OR REPLACE FUNCTION public.academic_save_alias(_subject text,_country text,_locale text,_label text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 PERFORM public.require_academic_editor();
 IF NOT EXISTS(SELECT 1 FROM public.subjects WHERE stable_key=_subject) OR _country NOT IN ('AR','CL','BR','CO','SV','MX') OR _locale IS DISTINCT FROM (CASE WHEN _country='BR' THEN 'pt-BR' ELSE 'es' END) OR length(trim(_label))<2 THEN RAISE EXCEPTION 'Denominación inválida'; END IF;
 INSERT INTO public.subject_aliases(subject_stable_key,country,locale,alias,origin) VALUES(_subject,_country,_locale,trim(_label),'editorial_translation') ON CONFLICT(subject_stable_key,country,locale) DO UPDATE SET alias=excluded.alias,version=public.subject_aliases.version+1;
 PERFORM public.audit('academic_alias',_subject,json_build_object('country',_country,'label',_label)::text);
END $$;
REVOKE ALL ON FUNCTION public.academic_save_alias(text,text,text,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.academic_save_alias(text,text,text,text) TO authenticated;