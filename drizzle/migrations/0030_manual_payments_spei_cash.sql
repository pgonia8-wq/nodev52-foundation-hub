ALTER TABLE public.payment_providers DROP CONSTRAINT payment_providers_kind_check;
ALTER TABLE public.payment_providers ADD CONSTRAINT payment_providers_kind_check CHECK (kind = ANY (ARRAY['stripe','mercadopago','spei','cash']));
ALTER TABLE public.payment_providers ADD COLUMN instructions text CHECK (instructions IS NULL OR char_length(instructions) <= 2000);

DROP FUNCTION public.admin_payment_provider_save(uuid,text,text,text,text[],boolean,boolean,text);
CREATE FUNCTION public.admin_payment_provider_save(_id uuid, _name text, _kind text, _mode text, _countries text[], _enabled boolean, _is_default boolean, _reason text, _instructions text DEFAULT NULL)
 RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$ DECLARE nid uuid;
BEGIN
 PERFORM public.admin_require('subscriptions');
 IF char_length(coalesce(trim(_reason),'')) < 5 THEN RAISE EXCEPTION 'Justificación obligatoria'; END IF;
 IF EXISTS (SELECT 1 FROM unnest(coalesce(_countries,'{}')) c WHERE c <> ALL (ARRAY['AR','CL','BR','CO','MX','SV'])) THEN RAISE EXCEPTION 'País no admitido'; END IF;
 IF _kind IN ('spei','cash') AND char_length(coalesce(trim(_instructions),'')) < 5 THEN RAISE EXCEPTION 'Agrega los datos de la cuenta o las indicaciones de pago'; END IF;
 IF _is_default THEN UPDATE public.payment_providers SET is_default=false WHERE is_default AND id IS DISTINCT FROM _id; END IF;
 IF _id IS NULL THEN
  INSERT INTO public.payment_providers(name,kind,mode,countries,enabled,is_default,created_by,instructions) VALUES(trim(_name),_kind,_mode,coalesce(_countries,'{}'),_enabled,_is_default,auth.uid(),nullif(trim(_instructions),'')) RETURNING id INTO nid;
 ELSE
  UPDATE public.payment_providers SET name=trim(_name),kind=_kind,mode=_mode,countries=coalesce(_countries,'{}'),enabled=_enabled,is_default=_is_default,instructions=nullif(trim(_instructions),''),updated_at=now() WHERE id=_id RETURNING id INTO nid;
  IF nid IS NULL THEN RAISE EXCEPTION 'Proveedor no encontrado'; END IF;
 END IF;
 PERFORM public.audit('payment_provider_save', nid::text, json_build_object('tipo',_kind,'modo',_mode,'activo',_enabled,'predeterminado',_is_default,'motivo',_reason)::text);
 RETURN nid;
END $function$;
REVOKE EXECUTE ON FUNCTION public.admin_payment_provider_save(uuid,text,text,text,text[],boolean,boolean,text,text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_payment_provider_save(uuid,text,text,text,text[],boolean,boolean,text,text) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.payment_options(_country text)
 RETURNS TABLE(id uuid, name text, kind text, mode text)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$ SELECT p.id, p.name, p.kind, p.mode FROM public.payment_providers p WHERE p.enabled AND (cardinality(p.countries)=0 OR _country = ANY(p.countries))
  AND (p.kind IN ('spei','cash') OR EXISTS (SELECT 1 FROM public.payment_provider_keys k WHERE k.provider_id=p.id)) ORDER BY p.is_default DESC, p.name $function$;