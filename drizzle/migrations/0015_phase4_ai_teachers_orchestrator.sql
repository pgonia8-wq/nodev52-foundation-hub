CREATE TABLE public.ai_classrooms(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),student_id uuid NOT NULL REFERENCES public.student_profiles(id),subject_stable_key text NOT NULL,created_at timestamptz NOT NULL DEFAULT now(),UNIQUE(student_id,subject_stable_key));
GRANT SELECT ON public.ai_classrooms TO authenticated; GRANT ALL ON public.ai_classrooms TO service_role;
ALTER TABLE public.ai_classrooms ENABLE ROW LEVEL SECURITY;
CREATE POLICY classroom_read ON public.ai_classrooms FOR SELECT TO authenticated USING(public.can_access_student(student_id,auth.uid()));

CREATE TABLE public.ai_sessions(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),classroom_id uuid NOT NULL REFERENCES public.ai_classrooms(id),opened_by uuid NOT NULL,access_mode text NOT NULL CHECK(access_mode IN ('suscripcion','prueba_personal')),created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.ai_sessions TO authenticated; GRANT ALL ON public.ai_sessions TO service_role;
ALTER TABLE public.ai_sessions ENABLE ROW LEVEL SECURITY;
CREATE POLICY session_read ON public.ai_sessions FOR SELECT TO authenticated USING(EXISTS(SELECT 1 FROM public.ai_classrooms c WHERE c.id=classroom_id AND public.can_access_student(c.student_id,auth.uid())));

CREATE TABLE public.ai_request_log(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),session_id uuid NOT NULL REFERENCES public.ai_sessions(id),user_id uuid NOT NULL,provider text NOT NULL,model text NOT NULL,run_id text,status text NOT NULL CHECK(status IN ('ok','error','cancelled')),error_code text,latency_ms int,input_tokens int,output_tokens int,created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.ai_request_log TO authenticated; GRANT ALL ON public.ai_request_log TO service_role;
ALTER TABLE public.ai_request_log ENABLE ROW LEVEL SECURITY;
CREATE POLICY log_staff ON public.ai_request_log FOR SELECT TO authenticated USING(public.has_role(auth.uid(),'owner') OR public.has_role(auth.uid(),'employee'));
COMMENT ON TABLE public.ai_request_log IS 'Trazabilidad técnica. Nunca guarda texto de conversación (Local First).';

CREATE TABLE public.safety_signals(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),classroom_id uuid NOT NULL REFERENCES public.ai_classrooms(id),session_id uuid NOT NULL REFERENCES public.ai_sessions(id),request_id uuid REFERENCES public.ai_request_log(id),kind text NOT NULL CHECK(kind IN ('fuera_de_programa','posible_peligro')),stage text NOT NULL DEFAULT 'sospecha' CHECK(stage IN ('sospecha','senal','escalado','confirmado','descartado')),ai_analysis text NOT NULL,evidence_excerpt text,created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.safety_signals TO authenticated; GRANT ALL ON public.safety_signals TO service_role;
ALTER TABLE public.safety_signals ENABLE ROW LEVEL SECURITY;
CREATE POLICY signal_staff ON public.safety_signals FOR SELECT TO authenticated USING(public.has_role(auth.uid(),'owner') OR public.has_role(auth.uid(),'employee'));
COMMENT ON TABLE public.safety_signals IS 'Análisis inicial IA = sospecha. Umbrales, evidencia y protocolos: PENDIENTE política maestra de seguridad.';

CREATE TABLE public.safety_signal_events(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),signal_id uuid NOT NULL REFERENCES public.safety_signals(id),from_stage text NOT NULL,to_stage text NOT NULL,note text NOT NULL,actor uuid NOT NULL,created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.safety_signal_events TO authenticated; GRANT ALL ON public.safety_signal_events TO service_role;
ALTER TABLE public.safety_signal_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY signal_event_staff ON public.safety_signal_events FOR SELECT TO authenticated USING(public.has_role(auth.uid(),'owner') OR public.has_role(auth.uid(),'employee'));
CREATE FUNCTION public.immutable_row() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ BEGIN RAISE EXCEPTION 'Registro inmutable'; END $$;
CREATE TRIGGER signal_events_immutable BEFORE UPDATE OR DELETE ON public.safety_signal_events FOR EACH ROW EXECUTE FUNCTION public.immutable_row();

CREATE FUNCTION public.safety_review(_id uuid,_stage text,_note text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE s public.safety_signals;
BEGIN
 PERFORM public.require_academic_editor();
 IF _stage NOT IN ('senal','escalado','confirmado','descartado') THEN RAISE EXCEPTION 'Etapa no válida'; END IF;
 IF length(trim(coalesce(_note,'')))<5 THEN RAISE EXCEPTION 'Agrega una nota de revisión'; END IF;
 SELECT * INTO s FROM public.safety_signals WHERE id=_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Señal no encontrada'; END IF;
 IF s.stage IN ('confirmado','descartado') THEN RAISE EXCEPTION 'Señal cerrada'; END IF;
 UPDATE public.safety_signals SET stage=_stage WHERE id=_id;
 INSERT INTO public.safety_signal_events(signal_id,from_stage,to_stage,note,actor) VALUES(_id,s.stage,_stage,_note,auth.uid());
END $$;
REVOKE ALL ON FUNCTION public.safety_review(uuid,text,text) FROM PUBLIC,anon; GRANT EXECUTE ON FUNCTION public.safety_review(uuid,text,text) TO authenticated;

CREATE FUNCTION public.ai_session(_student uuid,_subject text,_session uuid DEFAULT NULL) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE st public.student_profiles; sub public.subjects; cid uuid; sid uuid; mode text; staff boolean;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'no_autenticado'; END IF;
 IF NOT public.can_access_student(_student,auth.uid()) THEN RAISE EXCEPTION 'acceso_denegado'; END IF;
 SELECT * INTO st FROM public.student_profiles WHERE id=_student;
 IF NOT EXISTS(SELECT 1 FROM public.subject_enrollments WHERE student_id=_student AND subject_stable_key=_subject) THEN RAISE EXCEPTION 'no_inscrito'; END IF;
 SELECT * INTO sub FROM public.subjects WHERE stable_key=_subject AND status='published' AND level=st.level ORDER BY version DESC LIMIT 1;
 IF NOT FOUND THEN RAISE EXCEPTION 'materia_no_disponible'; END IF;
 staff := public.has_role(auth.uid(),'owner') OR public.has_role(auth.uid(),'employee');
 IF EXISTS(SELECT 1 FROM public.subscription_contracts WHERE student_id=_student AND subject_stable_key=_subject AND status='active' AND (period_end IS NULL OR period_end>now())) THEN mode:='suscripcion';
 ELSIF staff THEN mode:='prueba_personal';
 ELSE RAISE EXCEPTION 'requiere_suscripcion'; END IF;
 INSERT INTO public.ai_classrooms(student_id,subject_stable_key) VALUES(_student,_subject) ON CONFLICT(student_id,subject_stable_key) DO UPDATE SET subject_stable_key=EXCLUDED.subject_stable_key RETURNING id INTO cid;
 IF _session IS NOT NULL THEN
  SELECT id INTO sid FROM public.ai_sessions WHERE id=_session AND classroom_id=cid;
  IF sid IS NULL THEN RAISE EXCEPTION 'sesion_ajena'; END IF;
 ELSE
  INSERT INTO public.ai_sessions(classroom_id,opened_by,access_mode) VALUES(cid,auth.uid(),mode) RETURNING id INTO sid;
 END IF;
 RETURN jsonb_build_object('classroom_id',cid,'session_id',sid,'access_mode',mode,'subject_name',sub.name,'level',st.level,'grade',st.declared_grade,'country',st.country,'locale',st.locale,'is_minor',st.is_minor,'age',date_part('year',age(coalesce(st.birth_date,make_date(st.birth_year,1,1)))));
END $$;
REVOKE ALL ON FUNCTION public.ai_session(uuid,text,uuid) FROM PUBLIC,anon; GRANT EXECUTE ON FUNCTION public.ai_session(uuid,text,uuid) TO authenticated;