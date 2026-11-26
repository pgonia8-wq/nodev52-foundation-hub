CREATE TABLE public.admin_access (user_id uuid PRIMARY KEY, enabled boolean NOT NULL DEFAULT true, permissions text[] NOT NULL DEFAULT '{}', label text NOT NULL DEFAULT '', updated_by uuid, updated_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.admin_access TO authenticated;
GRANT ALL ON public.admin_access TO service_role;
ALTER TABLE public.admin_access ENABLE ROW LEVEL SECURITY;
CREATE POLICY admin_access_self ON public.admin_access FOR SELECT TO authenticated USING(user_id=auth.uid());
CREATE TABLE public.admin_provider_config (provider text PRIMARY KEY DEFAULT 'lovable', teacher_model text NOT NULL DEFAULT 'openai/gpt-6.1-sol', enabled boolean NOT NULL DEFAULT true, updated_by uuid, updated_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.admin_provider_config TO authenticated;
GRANT ALL ON public.admin_provider_config TO service_role;
ALTER TABLE public.admin_provider_config ENABLE ROW LEVEL SECURITY;
CREATE TABLE public.admin_review_requests (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), kind text NOT NULL, resource text NOT NULL, reason text NOT NULL, status text NOT NULL DEFAULT 'pending', requested_by uuid NOT NULL, decided_by uuid, decision_note text, created_at timestamptz NOT NULL DEFAULT now(), decided_at timestamptz);
GRANT SELECT ON public.admin_review_requests TO authenticated;
GRANT ALL ON public.admin_review_requests TO service_role;
ALTER TABLE public.admin_review_requests ENABLE ROW LEVEL SECURITY;
CREATE TABLE public.admin_audit (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), actor_id uuid NOT NULL, action text NOT NULL, resource text NOT NULL, reason text NOT NULL DEFAULT '', created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.admin_audit TO authenticated;
GRANT ALL ON public.admin_audit TO service_role;
ALTER TABLE public.admin_audit ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER admin_audit_immutable BEFORE UPDATE OR DELETE ON public.admin_audit FOR EACH ROW EXECUTE FUNCTION public.immutable_row();
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT EXISTS(SELECT 1 FROM public.user_roles r WHERE r.user_id=_user_id AND r.role=_role AND (_role NOT IN ('owner','employee') OR (coalesce(auth.jwt()->>'aal','')='aal2' AND NOT EXISTS(SELECT 1 FROM public.admin_access a WHERE a.user_id=_user_id AND NOT a.enabled))));
$$;
CREATE FUNCTION public.admin_can(_permission text) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT auth.uid() IS NOT NULL AND coalesce(auth.jwt()->>'aal','')='aal2' AND (public.has_role(auth.uid(),'owner') OR (_permission<>'staff' AND public.has_role(auth.uid(),'employee') AND EXISTS(SELECT 1 FROM public.admin_access a WHERE a.user_id=auth.uid() AND a.enabled AND _permission=ANY(a.permissions))));
$$;
CREATE FUNCTION public.admin_require(_permission text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN IF NOT public.admin_can(_permission) THEN RAISE EXCEPTION 'Acceso administrativo denegado: permiso o MFA requerido' USING ERRCODE='42501'; END IF; END $$;
REVOKE ALL ON FUNCTION public.admin_can(text), public.admin_require(text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.admin_can(text),public.admin_require(text) TO authenticated,service_role;
CREATE POLICY provider_admin_read ON public.admin_provider_config FOR SELECT TO authenticated USING(public.admin_can('providers'));
CREATE POLICY review_admin_read ON public.admin_review_requests FOR SELECT TO authenticated USING(public.admin_can('staff') OR (requested_by=auth.uid() AND (public.admin_can('evaluations') OR public.admin_can('export'))));
CREATE POLICY audit_admin_read ON public.admin_audit FOR SELECT TO authenticated USING(public.admin_can('audit'));
CREATE FUNCTION public.admin_identity() RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT jsonb_build_object('role',coalesce((SELECT r.role::text FROM public.user_roles r WHERE r.user_id=auth.uid() AND r.role IN ('owner','employee') ORDER BY CASE r.role WHEN 'owner' THEN 0 ELSE 1 END LIMIT 1),'none'),'enabled',NOT EXISTS(SELECT 1 FROM public.admin_access a WHERE a.user_id=auth.uid() AND NOT a.enabled),'permissions',coalesce((SELECT to_jsonb(a.permissions) FROM public.admin_access a WHERE a.user_id=auth.uid()),'[]'::jsonb),'aal',coalesce(auth.jwt()->>'aal','aal1'));
$$;
REVOKE ALL ON FUNCTION public.admin_identity() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.admin_identity() TO authenticated;
CREATE FUNCTION public.admin_read(_section text, _offset integer DEFAULT 0, _search text DEFAULT '') RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE rows jsonb; total bigint; cap text; off integer:=greatest(0,least(_offset,1000000)); term text:=left(coalesce(_search,''),120);
BEGIN
 cap:=CASE _section WHEN 'control' THEN 'control' WHEN 'users' THEN 'users' WHEN 'students' THEN 'users' WHEN 'guardians' THEN 'users' WHEN 'consents' THEN 'users' WHEN 'subscriptions' THEN 'subscriptions' WHEN 'curriculum' THEN 'academia' WHEN 'evaluations' THEN 'evaluations' WHEN 'evidence' THEN 'evaluations' WHEN 'reports' THEN 'evaluations' WHEN 'safety' THEN 'safety' WHEN 'devices' THEN 'infrastructure' WHEN 'checkpoints' THEN 'infrastructure' WHEN 'requests' THEN 'control' WHEN 'audit' THEN 'audit' WHEN 'staff' THEN 'staff' WHEN 'providers' THEN 'providers' ELSE NULL END;
 IF cap IS NULL THEN RAISE EXCEPTION 'Sección inválida'; END IF;
 IF _section='requests' THEN IF NOT (public.admin_can('staff') OR public.admin_can('evaluations') OR public.admin_can('export')) THEN RAISE EXCEPTION 'Acceso denegado'; END IF; ELSE PERFORM public.admin_require(cap); END IF;
 IF _section='control' THEN
 RETURN jsonb_build_object('metrics',jsonb_build_object('accounts',(SELECT count(*) FROM public.profiles),'students',(SELECT count(*) FROM public.student_profiles),'publishedSubjects',(SELECT count(DISTINCT stable_key) FROM public.subjects WHERE status='published'),'activeSubscriptions',(SELECT count(*) FROM public.subscription_contracts WHERE status='active' AND (period_end IS NULL OR period_end>now())),'openSignals',(SELECT count(*) FROM public.safety_signals WHERE stage NOT IN ('confirmado','descartado')),'pendingReviews',(SELECT count(*) FROM public.admin_review_requests WHERE status='pending'),'requestErrors24h',(SELECT count(*) FROM public.ai_request_log WHERE status='error' AND created_at>now()-interval '24 hours')));
 ELSIF _section='users' THEN
 SELECT count(*) INTO total FROM public.profiles WHERE concat_ws(' ',display_name,id::text,country) ILIKE '%'||term||'%';
 SELECT coalesce(jsonb_agg(to_jsonb(x)),'[]') INTO rows FROM (SELECT id,display_name,country,locale,account_type,onboarded,created_at FROM public.profiles WHERE concat_ws(' ',display_name,id::text,country) ILIKE '%'||term||'%' ORDER BY created_at DESC,id LIMIT 50 OFFSET off) x;
 ELSIF _section='students' THEN
 SELECT count(*) INTO total FROM public.student_profiles WHERE concat_ws(' ',display_name,id::text,country) ILIKE '%'||term||'%';
 SELECT coalesce(jsonb_agg(to_jsonb(x)),'[]') INTO rows FROM (SELECT id,display_name,country,locale,level,declared_grade,is_minor,created_at FROM public.student_profiles WHERE concat_ws(' ',display_name,id::text,country) ILIKE '%'||term||'%' ORDER BY created_at DESC,id LIMIT 50 OFFSET off) x;
 ELSIF _section='guardians' THEN
 SELECT count(*) INTO total FROM public.guardian_relationships;
 SELECT coalesce(jsonb_agg(to_jsonb(x)),'[]') INTO rows FROM (SELECT g.id,s.display_name AS student,g.guardian_id,p.display_name AS guardian,g.consent_version,g.consent_at,g.valid_until,g.revoked_at FROM public.guardian_relationships g JOIN public.student_profiles s ON s.id=g.student_id LEFT JOIN public.profiles p ON p.id=g.guardian_id ORDER BY g.created_at DESC,g.id LIMIT 50 OFFSET off) x;
 ELSIF _section='consents' THEN
 SELECT count(*) INTO total FROM public.legal_acceptances;
 SELECT coalesce(jsonb_agg(to_jsonb(x)),'[]') INTO rows FROM (SELECT a.id,a.user_id,a.student_id,a.country,a.purpose,a.accepted,a.created_at,d.kind,d.version,d.locale FROM public.legal_acceptances a JOIN public.legal_documents d ON d.id=a.document_id ORDER BY a.created_at DESC,a.id LIMIT 50 OFFSET off) x;
 ELSIF _section='subscriptions' THEN
 SELECT count(*) INTO total FROM public.subscription_contracts;
 SELECT coalesce(jsonb_agg(to_jsonb(x)),'[]') INTO rows FROM (SELECT id,student_id,subject_stable_key,country,currency,accepted_amount_minor,status,provider,period_start,period_end,accepted_at FROM public.subscription_contracts ORDER BY accepted_at DESC,id LIMIT 50 OFFSET off) x;
 ELSIF _section='curriculum' THEN
 SELECT count(*) INTO total FROM public.curriculum_packages;
 SELECT coalesce(jsonb_agg(to_jsonb(x)),'[]') INTO rows FROM (SELECT id,code,scope,country,locale,version,status FROM public.curriculum_packages ORDER BY code,id LIMIT 50 OFFSET off) x;
 ELSIF _section='evaluations' THEN
 SELECT count(*) INTO total FROM public.assessments WHERE concat_ws(' ',subject_stable_key,id::text,status) ILIKE '%'||term||'%';
 SELECT coalesce(jsonb_agg(to_jsonb(x)),'[]') INTO rows FROM (SELECT id,student_id,subject_stable_key,kind,status,rubric_version,mandatory,grader_agreement,scored_at FROM public.assessments WHERE concat_ws(' ',subject_stable_key,id::text,status) ILIKE '%'||term||'%' ORDER BY created_at DESC,id LIMIT 50 OFFSET off) x;
 ELSIF _section='evidence' THEN
 SELECT count(*) INTO total FROM public.assessment_evidence WHERE term='' OR assessment_id::text=term;
 SELECT coalesce(jsonb_agg(to_jsonb(x)),'[]') INTO rows FROM (SELECT id,assessment_id,competency,kind,score,aided,aid_source,novel,delayed_days,modality,created_at FROM public.assessment_evidence WHERE term='' OR assessment_id::text=term ORDER BY created_at DESC,id LIMIT 50 OFFSET off) x;
 ELSIF _section='reports' THEN
 SELECT count(*) INTO total FROM public.student_workday_reports;
 SELECT coalesce(jsonb_agg(to_jsonb(x)),'[]') INTO rows FROM (SELECT id,student_id,work_date,timezone,session_count,subjects,closed_at FROM public.student_workday_reports ORDER BY closed_at DESC,id LIMIT 50 OFFSET off) x;
 ELSIF _section='safety' THEN
 SELECT count(*) INTO total FROM public.safety_signals;
 SELECT coalesce(jsonb_agg(to_jsonb(x)),'[]') INTO rows FROM (SELECT id,kind,stage,priority,policy_version,ai_analysis,created_at FROM public.safety_signals ORDER BY created_at DESC,id LIMIT 50 OFFSET off) x;
 ELSIF _section='devices' THEN
 SELECT count(*) INTO total FROM public.sync_devices;
 SELECT coalesce(jsonb_agg(to_jsonb(x)),'[]') INTO rows FROM (SELECT id,student_id,device_id,label,created_at,revoked_at FROM public.sync_devices ORDER BY created_at DESC,id LIMIT 50 OFFSET off) x;
 ELSIF _section='checkpoints' THEN
 SELECT count(*) INTO total FROM public.sync_checkpoints;
 SELECT coalesce(jsonb_agg(to_jsonb(x)),'[]') INTO rows FROM (SELECT id,student_id,device_id,scope,seq,payload_hash,created_at FROM public.sync_checkpoints ORDER BY created_at DESC,id LIMIT 50 OFFSET off) x;
 ELSIF _section='requests' THEN
 SELECT count(*) INTO total FROM public.admin_review_requests WHERE public.admin_can('staff') OR requested_by=auth.uid();
 SELECT coalesce(jsonb_agg(to_jsonb(x)),'[]') INTO rows FROM (SELECT id,kind,resource,reason,status,requested_by,decided_by,decision_note,created_at FROM public.admin_review_requests WHERE public.admin_can('staff') OR requested_by=auth.uid() ORDER BY created_at DESC,id LIMIT 50 OFFSET off) x;
 ELSIF _section='audit' THEN
 SELECT count(*) INTO total FROM (SELECT id FROM public.admin_audit UNION ALL SELECT id FROM public.audit_events) a;
 SELECT coalesce(jsonb_agg(to_jsonb(x)),'[]') INTO rows FROM (SELECT id,actor_id,action,resource,reason,created_at FROM public.admin_audit UNION ALL SELECT id,actor_id,action,resource,reason,created_at FROM public.audit_events ORDER BY created_at DESC,id LIMIT 50 OFFSET off) x;
 ELSIF _section='staff' THEN
 SELECT count(*) INTO total FROM public.user_roles WHERE role IN ('owner','employee');
 SELECT coalesce(jsonb_agg(to_jsonb(x)),'[]') INTO rows FROM (SELECT r.user_id AS id,p.display_name,r.role,coalesce(a.enabled,true) AS enabled,coalesce(a.permissions,'{}') AS permissions,a.updated_at FROM public.user_roles r LEFT JOIN public.profiles p ON p.id=r.user_id LEFT JOIN public.admin_access a ON a.user_id=r.user_id WHERE r.role IN ('owner','employee') ORDER BY r.created_at,r.id LIMIT 50 OFFSET off) x;
 ELSIF _section='providers' THEN
 SELECT count(*) INTO total FROM public.admin_provider_config;
 SELECT coalesce(jsonb_agg(to_jsonb(x)),'[]') INTO rows FROM (SELECT provider,teacher_model,enabled,updated_at FROM public.admin_provider_config ORDER BY provider) x;
 END IF;
 INSERT INTO public.admin_audit(actor_id,action,resource) VALUES(auth.uid(),'read',_section);
 RETURN jsonb_build_object('rows',rows,'total',total,'offset',off);
END $$;
REVOKE ALL ON FUNCTION public.admin_read(text,integer,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.admin_read(text,integer,text) TO authenticated;
CREATE FUNCTION public.admin_staff_save(_email text,_permissions text[],_enabled boolean,_reason text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE uid uuid;
BEGIN
 PERFORM public.admin_require('staff');
 IF length(trim(_reason))<5 THEN RAISE EXCEPTION 'Justificación requerida'; END IF;
 IF NOT _permissions <@ ARRAY['control','users','academia','subscriptions','evaluations','safety','infrastructure','audit','export','providers']::text[] THEN RAISE EXCEPTION 'Permiso inválido'; END IF;
 SELECT id INTO uid FROM auth.users WHERE lower(email)=lower(trim(_email));
 IF uid IS NULL THEN RAISE EXCEPTION 'La cuenta debe existir antes de designarla'; END IF;
 IF EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=uid AND role='owner') THEN RAISE EXCEPTION 'No se modifica al propietario por esta operación'; END IF;
 INSERT INTO public.user_roles(user_id,role) VALUES(uid,'employee') ON CONFLICT(user_id,role) DO NOTHING;
 INSERT INTO public.admin_access(user_id,permissions,enabled,updated_by) VALUES(uid,_permissions,_enabled,auth.uid()) ON CONFLICT(user_id) DO UPDATE SET permissions=excluded.permissions,enabled=excluded.enabled,updated_by=auth.uid(),updated_at=now();
 INSERT INTO public.admin_audit(actor_id,action,resource,reason) VALUES(auth.uid(),CASE WHEN _enabled THEN 'staff_permissions' ELSE 'staff_revoked' END,uid::text,_reason);
END $$;
CREATE FUNCTION public.admin_revoke_staff(_user uuid,_reason text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
 PERFORM public.admin_require('staff'); IF length(trim(_reason))<5 THEN RAISE EXCEPTION 'Justificación requerida'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=_user AND role='employee') OR EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=_user AND role='owner') THEN RAISE EXCEPTION 'Solo empleados'; END IF;
 INSERT INTO public.admin_access(user_id,enabled,updated_by) VALUES(_user,false,auth.uid()) ON CONFLICT(user_id) DO UPDATE SET enabled=false,updated_by=auth.uid(),updated_at=now();
 INSERT INTO public.admin_audit(actor_id,action,resource,reason) VALUES(auth.uid(),'staff_revoked',_user::text,_reason);
END $$;
CREATE FUNCTION public.admin_provider_save(_model text,_enabled boolean,_reason text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
 PERFORM public.admin_require('providers'); IF length(trim(_reason))<5 THEN RAISE EXCEPTION 'Justificación requerida'; END IF;
 IF _model NOT IN ('openai/gpt-6.1-sol','openai/gpt-6-astra') THEN RAISE EXCEPTION 'Modelo no admitido por el adaptador'; END IF;
 INSERT INTO public.admin_provider_config(provider,teacher_model,enabled,updated_by) VALUES('lovable',_model,_enabled,auth.uid()) ON CONFLICT(provider) DO UPDATE SET teacher_model=_model,enabled=_enabled,updated_by=auth.uid(),updated_at=now();
 INSERT INTO public.admin_audit(actor_id,action,resource,reason) VALUES(auth.uid(),'provider_config','lovable',_reason);
END $$;
CREATE FUNCTION public.admin_request(_kind text,_resource text,_reason text) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE k uuid; BEGIN
 IF _kind='evaluation_review' THEN PERFORM public.admin_require('evaluations'); IF NOT EXISTS(SELECT 1 FROM public.assessments WHERE id::text=_resource AND status='scored') THEN RAISE EXCEPTION 'Evaluación corregida no encontrada'; END IF;
 ELSIF _kind='export' THEN PERFORM public.admin_require('export'); IF _resource<>'audit' THEN RAISE EXCEPTION 'Exportación solo de auditoría minimizada'; END IF;
 ELSE RAISE EXCEPTION 'Solicitud inválida'; END IF;
 IF length(trim(_reason))<5 OR length(_reason)>2000 THEN RAISE EXCEPTION 'Justificación requerida (5–2000 caracteres)'; END IF;
 INSERT INTO public.admin_review_requests(kind,resource,reason,requested_by) VALUES(_kind,_resource,_reason,auth.uid()) RETURNING id INTO k;
 INSERT INTO public.admin_audit(actor_id,action,resource,reason) VALUES(auth.uid(),'request_'||_kind,k::text,_reason); RETURN k;
END $$;
CREATE FUNCTION public.admin_decide(_id uuid,_approved boolean,_note text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE r public.admin_review_requests; BEGIN
 PERFORM public.admin_require('staff'); IF length(trim(_note))<5 OR length(_note)>2000 THEN RAISE EXCEPTION 'Nota de decisión requerida'; END IF;
 SELECT * INTO r FROM public.admin_review_requests WHERE id=_id FOR UPDATE; IF NOT FOUND OR r.status<>'pending' THEN RAISE EXCEPTION 'Solicitud no pendiente'; END IF;
 UPDATE public.admin_review_requests SET status=CASE WHEN _approved THEN 'approved' ELSE 'rejected' END,decided_by=auth.uid(),decision_note=_note,decided_at=now() WHERE id=_id;
 INSERT INTO public.admin_audit(actor_id,action,resource,reason) VALUES(auth.uid(),CASE WHEN _approved THEN 'request_approved' ELSE 'request_rejected' END,_id::text,_note);
END $$;
CREATE FUNCTION public.admin_export(_request uuid) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE r public.admin_review_requests; out jsonb; BEGIN
 PERFORM public.admin_require('export'); PERFORM public.admin_require('audit');
 SELECT * INTO r FROM public.admin_review_requests WHERE id=_request FOR UPDATE;
 IF NOT FOUND OR r.kind<>'export' OR r.status<>'approved' OR (r.requested_by<>auth.uid() AND NOT public.admin_can('staff')) THEN RAISE EXCEPTION 'Exportación no aprobada para esta cuenta'; END IF;
 SELECT coalesce(jsonb_agg(to_jsonb(x)),'[]') INTO out FROM (SELECT action,resource,created_at FROM public.admin_audit ORDER BY created_at DESC LIMIT 1000) x;
 UPDATE public.admin_review_requests SET status='fulfilled' WHERE id=_request;
 INSERT INTO public.admin_audit(actor_id,action,resource,reason) VALUES(auth.uid(),'export',_request::text,'Auditoría minimizada: máximo 1000 eventos, sin datos de alumno ni notas'); RETURN out;
END $$;
CREATE FUNCTION public.admin_device_revoke(_id uuid,_reason text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
 PERFORM public.admin_require('infrastructure'); IF length(trim(_reason))<5 THEN RAISE EXCEPTION 'Justificación requerida'; END IF;
 UPDATE public.sync_devices SET revoked_at=now(),revoked_by=auth.uid() WHERE id=_id AND revoked_at IS NULL; IF NOT FOUND THEN RAISE EXCEPTION 'Dispositivo no activo'; END IF;
 INSERT INTO public.admin_audit(actor_id,action,resource,reason) VALUES(auth.uid(),'device_revoked',_id::text,_reason);
END $$;
REVOKE ALL ON FUNCTION public.admin_staff_save(text,text[],boolean,text),public.admin_revoke_staff(uuid,text),public.admin_provider_save(text,boolean,text),public.admin_request(text,text,text),public.admin_decide(uuid,boolean,text),public.admin_export(uuid),public.admin_device_revoke(uuid,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.admin_staff_save(text,text[],boolean,text),public.admin_revoke_staff(uuid,text),public.admin_provider_save(text,boolean,text),public.admin_request(text,text,text),public.admin_decide(uuid,boolean,text),public.admin_export(uuid),public.admin_device_revoke(uuid,text) TO authenticated;
CREATE OR REPLACE FUNCTION public.require_academic_editor() RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN PERFORM public.admin_require('academia'); END $$;
CREATE POLICY g7_subject_scope_write ON public.subject_scope_config AS RESTRICTIVE FOR ALL TO authenticated USING(public.admin_can('academia') OR EXISTS(SELECT 1 FROM public.subjects s WHERE s.id=subject_id AND s.status='published')) WITH CHECK(public.admin_can('academia'));
CREATE POLICY g7_subject_private ON public.subjects AS RESTRICTIVE FOR SELECT TO authenticated USING(status='published' OR public.admin_can('academia'));
CREATE POLICY g7_packages_private ON public.curriculum_packages AS RESTRICTIVE FOR SELECT TO authenticated USING(status='published' OR public.admin_can('academia'));
CREATE POLICY g7_programs_private ON public.programs AS RESTRICTIVE FOR SELECT TO authenticated USING(status='published' OR public.admin_can('academia'));
CREATE POLICY g7_contracts_private ON public.subject_contracts AS RESTRICTIVE FOR SELECT TO authenticated USING(status='published' OR public.admin_can('academia'));
CREATE POLICY g7_editorial_events ON public.editorial_events AS RESTRICTIVE FOR SELECT TO authenticated USING(public.admin_can('academia'));
CREATE POLICY g7_scope_events ON public.subject_scope_events AS RESTRICTIVE FOR SELECT TO authenticated USING(public.admin_can('academia'));
CREATE POLICY g7_tariff_private ON public.commercial_tariffs AS RESTRICTIVE FOR SELECT TO authenticated USING((status='published' AND effective_at<=now()) OR public.admin_can('subscriptions'));
CREATE POLICY g7_tariff_history ON public.tariff_changes AS RESTRICTIVE FOR SELECT TO authenticated USING(public.admin_can('subscriptions'));
CREATE POLICY g7_ai_logs ON public.ai_request_log AS RESTRICTIVE FOR SELECT TO authenticated USING(public.admin_can('providers') OR public.admin_can('infrastructure'));
CREATE POLICY g7_signals ON public.safety_signals AS RESTRICTIVE FOR SELECT TO authenticated USING(public.admin_can('safety'));
CREATE POLICY g7_signal_events ON public.safety_signal_events AS RESTRICTIVE FOR SELECT TO authenticated USING(public.admin_can('safety'));
CREATE POLICY g7_audit_events ON public.audit_events AS RESTRICTIVE FOR SELECT TO authenticated USING(public.admin_can('audit') OR public.admin_can('academia'));
CREATE OR REPLACE FUNCTION public.safety_review(_id uuid,_stage text,_note text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE s public.safety_signals; BEGIN
 PERFORM public.admin_require('safety'); IF _stage NOT IN ('senal','escalado','confirmado','descartado') THEN RAISE EXCEPTION 'Etapa no válida'; END IF; IF length(trim(coalesce(_note,'')))<5 THEN RAISE EXCEPTION 'Agrega una nota de revisión'; END IF;
 SELECT * INTO s FROM public.safety_signals WHERE id=_id FOR UPDATE; IF NOT FOUND THEN RAISE EXCEPTION 'Señal no encontrada'; END IF; IF s.stage IN ('confirmado','descartado') THEN RAISE EXCEPTION 'Señal cerrada'; END IF;
 UPDATE public.safety_signals SET stage=_stage WHERE id=_id;
 INSERT INTO public.safety_signal_events(signal_id,from_stage,to_stage,note,actor) VALUES(_id,s.stage,_stage,_note,auth.uid());
 INSERT INTO public.admin_audit(actor_id,action,resource,reason) VALUES(auth.uid(),'safety_review',_id::text,_note);
END $$;
CREATE OR REPLACE FUNCTION public.ai_provider_resume() RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
 PERFORM public.admin_require('providers'); UPDATE public.ai_provider_state SET blocked_status=NULL,blocked_message=NULL,blocked_type=NULL,blocked_at=NULL,updated_at=now();
 INSERT INTO public.admin_audit(actor_id,action,resource) VALUES(auth.uid(),'ai_provider_resume','lovable');
END $$;
CREATE OR REPLACE FUNCTION public.tariff_save(_id uuid,_country text,_currency text,_program text,_amount bigint,_available boolean,_effective timestamptz) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE t public.commercial_tariffs; k uuid; oldamount bigint; BEGIN
 PERFORM public.admin_require('subscriptions');
 IF _id IS NOT NULL THEN SELECT * INTO t FROM public.commercial_tariffs WHERE id=_id FOR UPDATE; IF NOT FOUND OR t.status<>'draft' THEN RAISE EXCEPTION 'Borrador no editable'; END IF; oldamount:=t.amount_minor; UPDATE public.commercial_tariffs SET country=_country,currency=_currency,program_code=_program,amount_minor=_amount,available=_available,effective_at=_effective WHERE id=_id RETURNING id INTO k;
 ELSE SELECT amount_minor INTO oldamount FROM public.tariff_current(_country) WHERE program_code=_program; INSERT INTO public.commercial_tariffs(country,currency,program_code,amount_minor,available,effective_at,created_by) VALUES(_country,_currency,_program,_amount,_available,_effective,auth.uid()) RETURNING id INTO k; END IF;
 INSERT INTO public.tariff_changes(tariff_id,country,currency,program_code,previous_amount_minor,new_amount_minor,action,actor_id,effective_at) VALUES(k,_country,_currency,_program,oldamount,_amount,'draft_saved',auth.uid(),_effective);
 RETURN k;
END $$;
CREATE OR REPLACE FUNCTION public.tariff_publish(_id uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE t public.commercial_tariffs; oldamount bigint; BEGIN
 PERFORM public.admin_require('subscriptions'); SELECT * INTO t FROM public.commercial_tariffs WHERE id=_id FOR UPDATE; IF NOT FOUND OR t.status<>'draft' THEN RAISE EXCEPTION 'Solo publicar borradores'; END IF; PERFORM pg_advisory_xact_lock(hashtext(t.country||t.program_code)); SELECT amount_minor INTO oldamount FROM public.tariff_current(t.country) WHERE program_code=t.program_code;
 UPDATE public.commercial_tariffs SET status='published',published_at=now(),published_by=auth.uid() WHERE id=_id;
 INSERT INTO public.tariff_changes(tariff_id,country,currency,program_code,previous_amount_minor,new_amount_minor,action,actor_id,effective_at) VALUES(t.id,t.country,t.currency,t.program_code,oldamount,t.amount_minor,'published',auth.uid(),t.effective_at);
END $$;