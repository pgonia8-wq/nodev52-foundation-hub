-- RMDR-064/065: no automatic delegation or ownership transfer at majority.
CREATE OR REPLACE FUNCTION public.is_active_guardian(_student uuid, _user uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT EXISTS (SELECT 1 FROM public.guardian_relationships g
 JOIN public.student_profiles s ON s.id=g.student_id
 WHERE g.student_id=_student AND g.guardian_id=_user AND g.revoked_at IS NULL
 AND (g.valid_until IS NULL OR g.valid_until>now()) AND s.is_minor
 AND s.birth_date<=current_date AND public.age_from_date(s.birth_date) < public.adult_age());
$$;

CREATE OR REPLACE FUNCTION public.close_student_workday(_student uuid,_timezone text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE day date; rid uuid; n int; keys text[]; recipients int;
BEGIN
 IF auth.uid() IS NULL OR NOT public.can_access_student(_student,auth.uid()) THEN RAISE EXCEPTION 'acceso_denegado'; END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_timezone_names WHERE name=_timezone) THEN RAISE EXCEPTION 'Zona horaria no válida'; END IF;
 day:=(now() AT TIME ZONE _timezone)::date;
 SELECT count(DISTINCT r.session_id)::int,array_agg(DISTINCT c.subject_stable_key) INTO n,keys FROM public.ai_request_log r JOIN public.ai_sessions a ON a.id=r.session_id JOIN public.ai_classrooms c ON c.id=a.classroom_id WHERE c.student_id=_student AND r.status='ok' AND (r.created_at AT TIME ZONE _timezone)::date=day;
 INSERT INTO public.student_workday_reports(student_id,work_date,timezone,session_count,subjects,closed_by) VALUES(_student,day,_timezone,n,coalesce(keys,ARRAY[]::text[]),auth.uid()) ON CONFLICT(student_id,work_date) DO UPDATE SET session_count=excluded.session_count,subjects=excluded.subjects,closed_at=now(),closed_by=auth.uid() RETURNING id INTO rid;
 INSERT INTO public.student_notices(student_id,recipient_id,kind,report_id) SELECT _student,g.guardian_id,'daily',rid FROM public.guardian_relationships g WHERE g.student_id=_student AND public.is_active_guardian(_student,g.guardian_id) AND 'reports'=ANY(g.scope) ON CONFLICT DO NOTHING;
 INSERT INTO public.student_notices(student_id,recipient_id,kind,report_id) SELECT _student,s.owner_user_id,'daily',rid FROM public.student_profiles s WHERE s.id=_student AND s.owner_user_id IS NOT NULL ON CONFLICT DO NOTHING;
 SELECT count(*) INTO recipients FROM public.student_notices WHERE report_id=rid;
 RETURN jsonb_build_object('report_id',rid,'work_date',day,'closed_at',now(),'recipients',recipients,'email_status','domain_pending');
END $$;
