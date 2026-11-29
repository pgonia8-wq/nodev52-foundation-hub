-- Local candidate. Recovery never transfers vault keys or authenticates by DOB.
CREATE UNIQUE INDEX adult_one_owned_student ON public.student_profiles(owner_user_id) WHERE owner_user_id IS NOT NULL;
CREATE TABLE public.adult_handoffs(student_id uuid PRIMARY KEY REFERENCES public.student_profiles(id) ON DELETE CASCADE, candidate uuid NOT NULL REFERENCES public.profiles(id), issued_by uuid NOT NULL, expires_at timestamptz NOT NULL);
CREATE TABLE public.adult_report_grants(student_id uuid NOT NULL REFERENCES public.student_profiles(id) ON DELETE CASCADE, recipient uuid NOT NULL REFERENCES public.profiles(id), issuer uuid NOT NULL,since_at timestamptz NOT NULL,until_at timestamptz NOT NULL,PRIMARY KEY(student_id,recipient));
ALTER TABLE public.adult_handoffs ENABLE ROW LEVEL SECURITY; ALTER TABLE public.adult_report_grants ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.adult_handoffs,public.adult_report_grants FROM PUBLIC,anon,authenticated;
CREATE FUNCTION public.adult_handoff_issue(_student uuid,_candidate uuid,_case uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
 PERFORM public.admin_require('staff');
 IF _case IS NULL OR auth.uid()=_candidate OR NOT EXISTS(SELECT 1 FROM public.profiles WHERE id=_candidate AND account_type='adult') THEN RAISE EXCEPTION 'verificacion_requerida'; END IF;
 PERFORM 1 FROM public.student_profiles WHERE id=_student AND owner_user_id IS NULL AND public.age_from_date(birth_date)>=public.adult_age() FOR UPDATE;
 IF NOT FOUND OR EXISTS(SELECT 1 FROM public.guardian_relationships WHERE student_id=_student AND guardian_id=_candidate) OR EXISTS(SELECT 1 FROM public.student_profiles WHERE owner_user_id=_candidate) THEN RAISE EXCEPTION 'perfil_no_elegible'; END IF;
 INSERT INTO public.adult_handoffs VALUES(_student,_candidate,auth.uid(),now()+interval '24 hours') ON CONFLICT(student_id) DO UPDATE SET candidate=excluded.candidate,issued_by=excluded.issued_by,expires_at=excluded.expires_at;
 PERFORM public.audit('adult.handoff.offered','student:'||_student,'case:'||_case||';candidate:'||_candidate); END $$;
CREATE FUNCTION public.adult_handoff_accept(_student uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE u uuid:=auth.uid(); BEGIN
 PERFORM 1 FROM public.profiles WHERE id=u AND account_type='adult' FOR UPDATE; IF NOT FOUND THEN RAISE EXCEPTION 'no_autorizado'; END IF;
 PERFORM 1 FROM public.student_profiles WHERE id=_student AND owner_user_id IS NULL AND public.age_from_date(birth_date)>=public.adult_age() FOR UPDATE;
 IF NOT FOUND OR NOT EXISTS(SELECT 1 FROM public.adult_handoffs WHERE student_id=_student AND candidate=u AND expires_at>now() AND EXISTS(SELECT 1 FROM public.user_roles x WHERE x.user_id=issued_by AND x.role='owner') AND NOT EXISTS(SELECT 1 FROM public.admin_access x WHERE x.user_id=issued_by AND NOT x.enabled)) OR EXISTS(SELECT 1 FROM public.student_profiles WHERE owner_user_id=u) OR EXISTS(SELECT 1 FROM public.guardian_relationships WHERE student_id=_student AND guardian_id=u) THEN RAISE EXCEPTION 'no_autorizado'; END IF;
 UPDATE public.student_profiles SET owner_user_id=u,is_minor=false WHERE id=_student; UPDATE public.profiles SET onboarded=true WHERE id=u; DELETE FROM public.adult_handoffs WHERE student_id=_student; PERFORM public.audit('adult.handoff.accepted','student:'||_student,'explicit'); END $$;
CREATE FUNCTION public.adult_report_permission(_student uuid,_recipient uuid,_allow boolean) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
 IF _allow IS NULL OR _recipient IS NULL OR _recipient=auth.uid() OR NOT EXISTS(SELECT 1 FROM public.student_profiles WHERE id=_student AND owner_user_id=auth.uid() AND public.age_from_date(birth_date)>=public.adult_age()) THEN RAISE EXCEPTION 'no_autorizado'; END IF;
 IF _allow THEN INSERT INTO public.adult_report_grants VALUES(_student,_recipient,auth.uid(),now(),now()+interval '30 days') ON CONFLICT(student_id,recipient) DO UPDATE SET since_at=excluded.since_at,until_at=excluded.until_at,issuer=excluded.issuer;
 ELSE DELETE FROM public.adult_report_grants WHERE student_id=_student AND recipient=_recipient; END IF;
 PERFORM public.audit(CASE WHEN _allow THEN 'adult.reports.allowed' ELSE 'adult.reports.revoked' END,'student:'||_student,_recipient::text); END $$;
-- Restricted projection: no assessment results, chats, keys, notices or signals.
CREATE FUNCTION public.adult_shared_reports() RETURNS TABLE(student_id uuid,work_date date,session_count integer,subjects text[]) LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT r.student_id,r.work_date,r.session_count,r.subjects FROM public.student_workday_reports r JOIN public.adult_report_grants g ON g.student_id=r.student_id JOIN public.student_profiles s ON s.id=r.student_id AND s.owner_user_id=g.issuer WHERE g.recipient=auth.uid() AND g.until_at>now() AND r.closed_at>=g.since_at AND r.work_date>=(g.since_at AT TIME ZONE r.timezone)::date AND public.age_from_date(s.birth_date)>=public.adult_age() ORDER BY r.work_date DESC LIMIT 100; $$;
CREATE FUNCTION public.adult_my_permissions() RETURNS TABLE(student_id uuid,recipient uuid,until_at timestamptz) LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT g.student_id,g.recipient,g.until_at FROM public.adult_report_grants g JOIN public.student_profiles s ON s.id=g.student_id AND s.owner_user_id=auth.uid() WHERE g.issuer=auth.uid() AND g.until_at>now(); $$;
REVOKE ALL ON FUNCTION public.adult_handoff_issue(uuid,uuid,uuid),public.adult_handoff_accept(uuid),public.adult_report_permission(uuid,uuid,boolean),public.adult_shared_reports(),public.adult_my_permissions() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.adult_handoff_issue(uuid,uuid,uuid),public.adult_handoff_accept(uuid),public.adult_report_permission(uuid,uuid,boolean),public.adult_shared_reports(),public.adult_my_permissions() TO authenticated;
-- Only scoped guardians can read reports/notices; queued notices are not a permanent entitlement.
CREATE FUNCTION public.report_recipient_current(_student uuid,_user uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT EXISTS(SELECT 1 FROM public.student_profiles WHERE id=_student AND owner_user_id=_user) OR (public.is_active_guardian(_student,_user) AND EXISTS(SELECT 1 FROM public.guardian_relationships WHERE student_id=_student AND guardian_id=_user AND 'reports'=ANY(scope))); $$;
REVOKE ALL ON FUNCTION public.report_recipient_current(uuid,uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.report_recipient_current(uuid,uuid) TO authenticated,service_role;
ALTER POLICY notice_recipient ON public.student_notices USING(recipient_id=auth.uid() AND public.report_recipient_current(student_id,auth.uid()));
ALTER POLICY workday_reports_read ON public.student_workday_reports USING(public.report_recipient_current(student_id,auth.uid()));
-- Do not let clients fabricate the audit trail by calling the generic writer.
REVOKE EXECUTE ON FUNCTION public.audit(text,text,text) FROM PUBLIC,anon,authenticated;
-- A future delivery worker must call this BEFORE external delivery, never rely on a queued recipient alone.
CREATE FUNCTION public.notice_delivery_allowed(_id uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT EXISTS(SELECT 1 FROM public.student_notices n WHERE n.id=_id AND n.email_status='domain_pending' AND public.report_recipient_current(n.student_id,n.recipient_id)); $$;
REVOKE ALL ON FUNCTION public.notice_delivery_allowed(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.notice_delivery_allowed(uuid) TO service_role;
