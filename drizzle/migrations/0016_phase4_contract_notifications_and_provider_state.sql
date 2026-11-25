CREATE TABLE public.ai_provider_state(provider text PRIMARY KEY,blocked_status int,blocked_message text,blocked_type text,blocked_at timestamptz,updated_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.ai_provider_state TO authenticated; GRANT ALL ON public.ai_provider_state TO service_role;
ALTER TABLE public.ai_provider_state ENABLE ROW LEVEL SECURITY;
CREATE POLICY provider_state_staff ON public.ai_provider_state FOR SELECT TO authenticated USING(public.has_role(auth.uid(),'owner'));
CREATE TABLE public.student_workday_reports(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),student_id uuid NOT NULL REFERENCES public.student_profiles(id),work_date date NOT NULL,timezone text NOT NULL,session_count int NOT NULL,subjects text[] NOT NULL,closed_at timestamptz NOT NULL DEFAULT now(),closed_by uuid NOT NULL,UNIQUE(student_id,work_date));
GRANT SELECT ON public.student_workday_reports TO authenticated; GRANT ALL ON public.student_workday_reports TO service_role;
ALTER TABLE public.student_workday_reports ENABLE ROW LEVEL SECURITY;
CREATE POLICY workday_reports_read ON public.student_workday_reports FOR SELECT TO authenticated USING(public.can_access_student(student_id,auth.uid()));
COMMENT ON TABLE public.student_workday_reports IS 'Resumen operativo al cierre diario, sin notas, texto ni expediente. La evaluación pedagógica es fase 5.';
CREATE TABLE public.student_notices(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),student_id uuid NOT NULL REFERENCES public.student_profiles(id),recipient_id uuid NOT NULL,kind text NOT NULL CHECK(kind IN ('daily','emergency')),report_id uuid REFERENCES public.student_workday_reports(id),signal_id uuid REFERENCES public.safety_signals(id),created_at timestamptz NOT NULL DEFAULT now(),read_at timestamptz,email_status text NOT NULL DEFAULT 'domain_pending' CHECK(email_status IN ('domain_pending','sent','suppressed','failed')),UNIQUE(recipient_id,report_id),UNIQUE(recipient_id,signal_id));
GRANT SELECT ON public.student_notices TO authenticated; GRANT ALL ON public.student_notices TO service_role;
ALTER TABLE public.student_notices ENABLE ROW LEVEL SECURITY;
CREATE POLICY notice_recipient ON public.student_notices FOR SELECT TO authenticated USING(recipient_id=auth.uid() AND public.can_access_student(student_id,auth.uid()));
ALTER TABLE public.safety_signals ADD COLUMN priority text NOT NULL DEFAULT 'revision' CHECK(priority IN ('revision','emergencia'));
ALTER TABLE public.safety_signals ADD COLUMN policy_version text;
COMMENT ON COLUMN public.safety_signals.evidence_excerpt IS 'DEPRECATED: no conversation excerpts stored in Cloud; source evidence remains encrypted on device.';
CREATE FUNCTION public.safety_notice_now() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE st public.student_profiles;
BEGIN
 IF NEW.priority<>'emergencia' THEN RETURN NEW; END IF;
 SELECT s.* INTO st FROM public.student_profiles s JOIN public.ai_classrooms c ON c.student_id=s.id WHERE c.id=NEW.classroom_id;
 INSERT INTO public.student_notices(student_id,recipient_id,kind,signal_id)
 SELECT st.id,g.guardian_id,'emergency',NEW.id FROM public.guardian_relationships g WHERE g.student_id=st.id AND g.revoked_at IS NULL AND (g.valid_until IS NULL OR g.valid_until>now()) AND 'reports'=ANY(g.scope) ON CONFLICT DO NOTHING;
 IF st.owner_user_id IS NOT NULL THEN INSERT INTO public.student_notices(student_id,recipient_id,kind,signal_id) VALUES(st.id,st.owner_user_id,'emergency',NEW.id) ON CONFLICT DO NOTHING; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER safety_immediate_notice AFTER INSERT ON public.safety_signals FOR EACH ROW EXECUTE FUNCTION public.safety_notice_now();
CREATE FUNCTION public.close_student_workday(_student uuid,_timezone text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE day date; rid uuid; n int; keys text[]; recipients int;
BEGIN
 IF auth.uid() IS NULL OR NOT public.can_access_student(_student,auth.uid()) THEN RAISE EXCEPTION 'acceso_denegado'; END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_timezone_names WHERE name=_timezone) THEN RAISE EXCEPTION 'Zona horaria no válida'; END IF;
 day:=(now() AT TIME ZONE _timezone)::date;
 SELECT count(DISTINCT r.session_id)::int,array_agg(DISTINCT c.subject_stable_key) INTO n,keys FROM public.ai_request_log r JOIN public.ai_sessions a ON a.id=r.session_id JOIN public.ai_classrooms c ON c.id=a.classroom_id WHERE c.student_id=_student AND r.status='ok' AND (r.created_at AT TIME ZONE _timezone)::date=day;
 INSERT INTO public.student_workday_reports(student_id,work_date,timezone,session_count,subjects,closed_by) VALUES(_student,day,_timezone,n,coalesce(keys,ARRAY[]::text[]),auth.uid()) ON CONFLICT(student_id,work_date) DO UPDATE SET session_count=excluded.session_count,subjects=excluded.subjects,closed_at=now(),closed_by=auth.uid() RETURNING id INTO rid;
 INSERT INTO public.student_notices(student_id,recipient_id,kind,report_id) SELECT _student,g.guardian_id,'daily',rid FROM public.guardian_relationships g WHERE g.student_id=_student AND g.revoked_at IS NULL AND (g.valid_until IS NULL OR g.valid_until>now()) AND 'reports'=ANY(g.scope) ON CONFLICT DO NOTHING;
 INSERT INTO public.student_notices(student_id,recipient_id,kind,report_id) SELECT _student,s.owner_user_id,'daily',rid FROM public.student_profiles s WHERE s.id=_student AND s.owner_user_id IS NOT NULL ON CONFLICT DO NOTHING;
 SELECT count(*) INTO recipients FROM public.student_notices WHERE report_id=rid;
 RETURN jsonb_build_object('report_id',rid,'work_date',day,'closed_at',now(),'recipients',recipients,'email_status','domain_pending');
END $$;
REVOKE ALL ON FUNCTION public.close_student_workday(uuid,text) FROM PUBLIC,anon; GRANT EXECUTE ON FUNCTION public.close_student_workday(uuid,text) TO authenticated;
CREATE FUNCTION public.ai_provider_resume() RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN PERFORM public.require_academic_editor(); IF NOT public.has_role(auth.uid(),'owner') THEN RAISE EXCEPTION 'Solo propietario'; END IF; UPDATE public.ai_provider_state SET blocked_status=NULL,blocked_message=NULL,blocked_type=NULL,blocked_at=NULL,updated_at=now(); INSERT INTO public.audit_log(actor_id,action,entity_type,detail) VALUES(auth.uid(),'ai_provider_resume','ai_provider','{}'::jsonb); END $$;
REVOKE ALL ON FUNCTION public.ai_provider_resume() FROM PUBLIC,anon; GRANT EXECUTE ON FUNCTION public.ai_provider_resume() TO authenticated;
CREATE OR REPLACE FUNCTION public.ai_session(_student uuid,_subject text,_session uuid DEFAULT NULL) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE st public.student_profiles; sub public.subjects; cid uuid; sid uuid; mode text; staff boolean; prog text; contract_id uuid; choice jsonb;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'no_autenticado'; END IF;
 IF NOT public.can_access_student(_student,auth.uid()) THEN RAISE EXCEPTION 'acceso_denegado'; END IF;
 SELECT * INTO st FROM public.student_profiles WHERE id=_student;
 IF NOT EXISTS(SELECT 1 FROM public.subject_enrollments WHERE student_id=_student AND subject_stable_key=_subject) THEN RAISE EXCEPTION 'no_inscrito'; END IF;
 SELECT * INTO sub FROM public.subjects WHERE stable_key=_subject AND status='published' AND level=st.level ORDER BY version DESC LIMIT 1;
 IF NOT FOUND THEN RAISE EXCEPTION 'materia_no_disponible'; END IF;
 staff:=public.has_role(auth.uid(),'owner') OR public.has_role(auth.uid(),'employee');
 SELECT sc.id,t.program_code INTO contract_id,prog FROM public.subscription_contracts sc JOIN public.commercial_tariffs t ON t.id=sc.tariff_id WHERE sc.student_id=_student AND sc.subject_stable_key=_subject AND sc.status='active' AND (sc.period_start IS NULL OR sc.period_start<=now()) AND (sc.period_end IS NULL OR sc.period_end>now()) ORDER BY sc.accepted_at DESC LIMIT 1;
 IF contract_id IS NOT NULL THEN mode:='suscripcion'; ELSIF staff THEN mode:='prueba_personal'; ELSE RAISE EXCEPTION 'requiere_suscripcion'; END IF;
 SELECT p.choice INTO choice FROM public.student_study_plans p WHERE p.student_id=_student AND p.subject_stable_key=_subject;
 IF choice IS NULL AND NOT staff THEN RAISE EXCEPTION 'programa_no_definido'; END IF;
 IF prog IS NULL THEN prog:=CASE choice->>'program' WHEN 'basico' THEN 'basic' WHEN 'intermedio' THEN 'intermediate_'||(choice->>'sessionHours') WHEN 'intensivo' THEN 'intensive_'||(choice->>'dailyHours') ELSE 'prueba_personal' END; END IF;
 INSERT INTO public.ai_classrooms(student_id,subject_stable_key) VALUES(_student,_subject) ON CONFLICT(student_id,subject_stable_key) DO UPDATE SET subject_stable_key=EXCLUDED.subject_stable_key RETURNING id INTO cid;
 IF _session IS NOT NULL THEN SELECT id INTO sid FROM public.ai_sessions WHERE id=_session AND classroom_id=cid AND opened_by=auth.uid(); IF sid IS NULL THEN RAISE EXCEPTION 'sesion_ajena'; END IF;
 ELSE INSERT INTO public.ai_sessions(classroom_id,opened_by,access_mode) VALUES(cid,auth.uid(),mode) RETURNING id INTO sid; END IF;
 RETURN jsonb_build_object('classroom_id',cid,'session_id',sid,'access_mode',mode,'subject_name',sub.name,'level',st.level,'grade',st.declared_grade,'country',st.country,'locale',st.locale,'program',prog,'contract_id',contract_id,'is_minor',st.is_minor,'age',date_part('year',age(coalesce(st.birth_date,make_date(st.birth_year,1,1)))));
END $$;
REVOKE ALL ON FUNCTION public.ai_session(uuid,text,uuid) FROM PUBLIC,anon; GRANT EXECUTE ON FUNCTION public.ai_session(uuid,text,uuid) TO authenticated;