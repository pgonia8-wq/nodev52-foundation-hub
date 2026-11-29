DROP FUNCTION public.manual_confirm(uuid,text);
CREATE TABLE public.settlement_channels(provider_id uuid REFERENCES public.payment_providers(id) ON DELETE CASCADE, mode text NOT NULL CHECK(mode IN ('test','live')), kind text NOT NULL CHECK(kind IN ('spei','cash')), PRIMARY KEY(provider_id,mode,kind));
ALTER TABLE public.settlement_channels ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.settlement_channels FROM PUBLIC,anon,authenticated;
GRANT ALL ON public.settlement_channels TO service_role;
ALTER FUNCTION public.manual_order(uuid,uuid,text,text[]) RENAME TO create_offline_order_internal;
REVOKE ALL ON FUNCTION public.create_offline_order_internal(uuid,uuid,text,text[]) FROM PUBLIC,anon,authenticated;
CREATE FUNCTION public.manual_order(_student uuid,_provider uuid,_program text,_subjects text[]) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN IF NOT EXISTS(SELECT FROM payment_providers p JOIN settlement_channels s ON (p.id,p.mode,p.kind)=(s.provider_id,s.mode,s.kind) WHERE p.id=_provider FOR SHARE OF p,s) THEN RAISE EXCEPTION 'Confirmación automática no disponible'; END IF;
RETURN public.create_offline_order_internal(_student,_provider,_program,_subjects); END $$;
REVOKE ALL ON FUNCTION public.manual_order(uuid,uuid,text,text[]) FROM PUBLIC,anon; GRANT EXECUTE ON FUNCTION public.manual_order(uuid,uuid,text,text[]) TO authenticated;
CREATE FUNCTION public.settle_provider_payment(_order uuid,_provider uuid,_kind text,_mode text,_amount bigint,_currency text,_receipt text) RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE o checkout_orders; receipt text=_receipt;
BEGIN
 IF _receipt IS NULL OR _receipt !~ '^[A-Za-z0-9_-]{1,100}$' THEN RAISE EXCEPTION 'Referencia no válida'; END IF;
 SELECT * INTO STRICT o FROM checkout_orders WHERE id=_order AND provider_kind IN ('cash','spei') AND manual_instructions IS NOT NULL FOR UPDATE;
 IF o.provider_id IS DISTINCT FROM _provider OR o.provider_kind IS DISTINCT FROM _kind OR o.provider_mode IS DISTINCT FROM _mode OR o.total_minor IS DISTINCT FROM _amount OR o.currency IS DISTINCT FROM _currency THEN RAISE EXCEPTION 'Movimiento incompatible'; END IF;
 IF o.status='paid' AND o.provider_payment_id=receipt THEN RETURN 'paid'; END IF;
 IF o.status<>'pending' THEN RAISE EXCEPTION 'Estado o referencia incompatible'; END IF;
 PERFORM 1 FROM student_profiles WHERE id=o.student_id FOR UPDATE;
 IF EXISTS(SELECT 1 FROM subscription_contracts c,jsonb_array_elements(o.lines)e WHERE c.student_id=o.student_id AND c.status='active' AND coalesce(c.period_end,'infinity')>now() AND c.subject_stable_key=e->>'subjectKey') THEN RAISE EXCEPTION 'Orden solapada: conciliar antes de confirmar'; END IF;
 UPDATE checkout_orders SET status='paid',paid_at=now(),provider_payment_id=receipt WHERE id=o.id;
 INSERT INTO subscription_contracts(student_id,subject_stable_key,tariff_id,country,currency,accepted_amount_minor,accepted_by,accepted_at,provider,provider_subscription_id,status,period_start,period_end) SELECT o.student_id,e->>'subjectKey',(e->>'tariffId')::uuid,o.country,o.currency,(e->>'amountMinor')::bigint,o.created_by,now(),o.provider_kind,o.id::text||':'||(e->>'subjectKey'),'active',now(),now()+interval '30 days' FROM jsonb_array_elements(o.lines)e;
 PERFORM audit('provider_settlement_confirmed',o.id::text,json_build_object('method',o.provider_kind,'amount_minor',o.total_minor,'currency',o.currency,'receipt',receipt)::text); RETURN 'paid';
END $$;

REVOKE ALL ON FUNCTION public.settle_provider_payment(uuid,uuid,text,text,bigint,text,text) FROM PUBLIC,anon,authenticated; GRANT EXECUTE ON FUNCTION public.settle_provider_payment(uuid,uuid,text,text,bigint,text,text) TO service_role;
CREATE OR REPLACE FUNCTION public.payment_options(_country text)
 RETURNS TABLE(id uuid, name text, kind text, mode text)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$ SELECT p.id, p.name, p.kind, p.mode FROM public.payment_providers p WHERE p.enabled AND (cardinality(p.countries)=0 OR _country = ANY(p.countries))
  AND ((p.kind IN ('spei','cash') AND EXISTS (SELECT FROM public.settlement_channels s WHERE s.provider_id=p.id AND s.mode=p.mode AND s.kind=p.kind)) OR (p.kind NOT IN ('spei','cash') AND EXISTS (SELECT 1 FROM public.payment_provider_keys k WHERE k.provider_id=p.id))) ORDER BY p.is_default DESC, p.name $function$;
