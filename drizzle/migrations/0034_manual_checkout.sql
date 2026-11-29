ALTER TABLE public.checkout_orders ADD COLUMN manual_instructions text;
CREATE UNIQUE INDEX manual_receipt_unique ON public.checkout_orders(provider_kind,provider_mode,provider_payment_id) WHERE provider_kind IN ('cash','spei');
CREATE FUNCTION public.manual_order(_student uuid,_provider uuid,_program text,_subjects text[]) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE st student_profiles; p payment_providers; t commercial_tariffs; l jsonb='[]'; k text; oid uuid; ad bigint; n int; inc int; amt bigint; total bigint=0; choice jsonb; keys text[];
BEGIN
 IF auth.uid() IS NULL OR NOT coalesce(can_access_student(_student,auth.uid()),false) THEN RAISE EXCEPTION 'Sin acceso al estudiante'; END IF;
 SELECT * INTO STRICT st FROM student_profiles WHERE id=_student FOR UPDATE;
 SELECT * INTO STRICT p FROM payment_providers WHERE id=_provider AND enabled AND kind IN ('spei','cash') AND (cardinality(countries)=0 OR st.country=ANY(countries)) AND (kind<>'spei' OR st.country='MX') AND length(trim(instructions))>=5;
 IF NOT coalesce(cardinality(_subjects) BETWEEN 1 AND 20,false) OR cardinality(_subjects)<>(SELECT count(DISTINCT x) FROM unnest(_subjects)x) THEN RAISE EXCEPTION 'Selección no válida'; END IF;
 SELECT array_agg(x ORDER BY x) INTO keys FROM unnest(_subjects)x WHERE NOT EXISTS(SELECT 1 FROM subscription_contracts c WHERE c.student_id=_student AND c.subject_stable_key=x AND c.status='active' AND coalesce(c.period_end,'infinity')>now());
 IF keys IS NULL THEN RAISE EXCEPTION 'Materias ya activas'; END IF;
 SELECT id INTO oid FROM checkout_orders o WHERE student_id=_student AND provider_id=p.id AND provider_mode=p.mode AND created_by=auth.uid() AND program_code=_program AND status='pending' AND manual_instructions IS NOT NULL AND (SELECT array_agg(e->>'subjectKey' ORDER BY e->>'subjectKey') FROM jsonb_array_elements(o.lines)e)=keys LIMIT 1;
 IF FOUND THEN RETURN oid; END IF;
 SELECT * INTO STRICT t FROM tariff_current(st.country) WHERE program_code=_program AND available;
 SELECT amount_minor INTO ad FROM addon_price_current(st.country) WHERE program_code=_program;
 SELECT (included_by_program->>_program)::int INTO STRICT inc FROM commercial_bundle_settings WHERE id=1;
 IF inc IS NULL OR inc NOT BETWEEN 1 AND 10 THEN RAISE EXCEPTION 'Programa sin configurar'; END IF;
 SELECT count(DISTINCT subject_stable_key) INTO n FROM subscription_contracts WHERE student_id=_student AND status='active' AND coalesce(period_end,'infinity')>now();
 choice=CASE WHEN _program='basic' THEN jsonb_build_object('program','basico','daysPerWeek',1) WHEN _program LIKE 'intermediate_%' THEN jsonb_build_object('program','intermedio','sessionHours',right(_program,1)::int) ELSE jsonb_build_object('program','intensivo','dailyHours',right(_program,1)::int,'saturday',false) END;
 FOREACH k IN ARRAY keys LOOP
 PERFORM select_student_subject(_student,k,true); PERFORM study_plan_save(_student,k,choice);
 amt=CASE WHEN n>=inc THEN coalesce(ad,t.amount_minor) ELSE t.amount_minor END;
 l=l||jsonb_build_array(jsonb_build_object('subjectKey',k,'tariffId',t.id,'amountMinor',amt,'addon',n>=inc)); total=total+amt; n=n+1;
 END LOOP;
 INSERT INTO checkout_orders(student_id,created_by,provider_id,provider_kind,provider_mode,country,currency,program_code,lines,total_minor,manual_instructions) VALUES(_student,auth.uid(),p.id,p.kind,p.mode,st.country,t.currency,_program,l,total,p.instructions) RETURNING id INTO oid; RETURN oid;
END $$;
CREATE FUNCTION public.manual_confirm(_order uuid,_receipt text) RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE o checkout_orders; receipt text=upper(trim(_receipt));
BEGIN
 PERFORM admin_require('subscriptions'); IF receipt IS NULL OR receipt !~ '^[A-Z0-9_-]{4,80}$' THEN RAISE EXCEPTION 'Referencia no válida'; END IF;
 SELECT * INTO STRICT o FROM checkout_orders WHERE id=_order AND provider_kind IN ('cash','spei') AND manual_instructions IS NOT NULL FOR UPDATE;
 IF o.status='paid' AND o.provider_payment_id=receipt THEN RETURN 'paid'; END IF;
 IF o.status<>'pending' THEN RAISE EXCEPTION 'Estado o referencia incompatible'; END IF;
 IF o.provider_mode='test' AND current_setting('nodev52.manual_sandbox',true) IS DISTINCT FROM 'on' THEN RAISE EXCEPTION 'Confirmación de prueba solo en entorno aislado'; END IF;
 PERFORM 1 FROM student_profiles WHERE id=o.student_id FOR UPDATE;
 IF EXISTS(SELECT 1 FROM subscription_contracts c,jsonb_array_elements(o.lines)e WHERE c.student_id=o.student_id AND c.status='active' AND coalesce(c.period_end,'infinity')>now() AND c.subject_stable_key=e->>'subjectKey') THEN RAISE EXCEPTION 'Orden solapada: conciliar antes de confirmar'; END IF;
 UPDATE checkout_orders SET status='paid',paid_at=now(),provider_payment_id=receipt WHERE id=o.id;
 INSERT INTO subscription_contracts(student_id,subject_stable_key,tariff_id,country,currency,accepted_amount_minor,accepted_by,accepted_at,provider,provider_subscription_id,status,period_start,period_end) SELECT o.student_id,e->>'subjectKey',(e->>'tariffId')::uuid,o.country,o.currency,(e->>'amountMinor')::bigint,o.created_by,now(),o.provider_kind,o.id::text||':'||(e->>'subjectKey'),'active',now(),now()+interval '30 days' FROM jsonb_array_elements(o.lines)e;
 PERFORM audit('manual_payment_confirmed',o.id::text,json_build_object('method',o.provider_kind,'amount_minor',o.total_minor,'currency',o.currency,'receipt',receipt)::text); RETURN 'paid';
END $$;
REVOKE ALL ON FUNCTION public.manual_order(uuid,uuid,text,text[]),public.manual_confirm(uuid,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.manual_order(uuid,uuid,text,text[]),public.manual_confirm(uuid,text) TO authenticated;
