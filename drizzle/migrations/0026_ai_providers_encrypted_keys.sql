CREATE TABLE public.ai_providers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (length(name) BETWEEN 2 AND 80),
  kind text NOT NULL CHECK (kind IN ('lovable','openai','openai_compatible')),
  base_url text CHECK (base_url IS NULL OR (base_url ~ '^https://[^\s]+$' AND length(base_url) <= 500)),
  model text NOT NULL CHECK (model ~ '^[A-Za-z0-9._:/@-]{1,120}$'),
  deployment text CHECK (deployment IS NULL OR deployment ~ '^[A-Za-z0-9._-]{1,120}$'),
  api_version text CHECK (api_version IS NULL OR api_version ~ '^[A-Za-z0-9._-]{1,40}$'),
  enabled boolean NOT NULL DEFAULT true,
  is_default boolean NOT NULL DEFAULT false,
  updated_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX ai_providers_one_default ON public.ai_providers (is_default) WHERE is_default;
GRANT SELECT ON public.ai_providers TO authenticated;
GRANT ALL ON public.ai_providers TO service_role;
ALTER TABLE public.ai_providers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "staff read providers" ON public.ai_providers FOR SELECT TO authenticated USING (public.admin_can('providers'));

-- Claves cifradas (AES-GCM en servidor). Sin acceso para usuarios: solo service_role.
CREATE TABLE public.ai_provider_keys (
  provider_id uuid PRIMARY KEY REFERENCES public.ai_providers(id) ON DELETE CASCADE,
  ciphertext text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.ai_provider_keys TO service_role;
ALTER TABLE public.ai_provider_keys ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.ai_teacher_agents ADD COLUMN provider_id uuid REFERENCES public.ai_providers(id) ON DELETE SET NULL;
ALTER TABLE public.ai_teacher_agents DROP CONSTRAINT IF EXISTS ai_teacher_agents_model_check;
ALTER TABLE public.ai_teacher_agents ADD CONSTRAINT ai_teacher_agents_model_fmt CHECK (model IS NULL OR model ~ '^[A-Za-z0-9._:/@-]{1,120}$');

CREATE FUNCTION public.admin_ai_provider_save(_id uuid, _name text, _kind text, _base_url text, _model text, _deployment text, _api_version text, _enabled boolean, _is_default boolean, _reason text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r uuid;
BEGIN
  PERFORM public.admin_require('providers');
  IF length(trim(coalesce(_reason,''))) < 5 THEN RAISE EXCEPTION 'Justificación requerida'; END IF;
  IF _kind = 'openai_compatible' AND coalesce(_base_url,'') = '' THEN RAISE EXCEPTION 'URL base requerida'; END IF;
  IF _is_default THEN UPDATE public.ai_providers SET is_default = false WHERE is_default AND id IS DISTINCT FROM _id; END IF;
  IF _id IS NULL THEN
    INSERT INTO public.ai_providers(name,kind,base_url,model,deployment,api_version,enabled,is_default,updated_by)
    VALUES (_name,_kind,nullif(_base_url,''),_model,nullif(_deployment,''),nullif(_api_version,''),_enabled,_is_default,auth.uid()) RETURNING id INTO r;
  ELSE
    UPDATE public.ai_providers SET name=_name,kind=_kind,base_url=nullif(_base_url,''),model=_model,deployment=nullif(_deployment,''),api_version=nullif(_api_version,''),enabled=_enabled,is_default=_is_default,updated_by=auth.uid(),updated_at=now() WHERE id=_id RETURNING id INTO r;
    IF r IS NULL THEN RAISE EXCEPTION 'Proveedor no encontrado'; END IF;
  END IF;
  INSERT INTO public.admin_audit(actor_id,action,resource,reason) VALUES (auth.uid(),'ai_provider_save',r::text||':'||_kind||':'||_model,_reason);
  RETURN r;
END $$;
REVOKE ALL ON FUNCTION public.admin_ai_provider_save(uuid,text,text,text,text,text,text,boolean,boolean,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_ai_provider_save(uuid,text,text,text,text,text,text,boolean,boolean,text) TO authenticated;

CREATE FUNCTION public.admin_ai_provider_delete(_id uuid, _reason text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.admin_require('providers');
  IF length(trim(coalesce(_reason,''))) < 5 THEN RAISE EXCEPTION 'Justificación requerida'; END IF;
  DELETE FROM public.ai_providers WHERE id = _id;
  INSERT INTO public.admin_audit(actor_id,action,resource,reason) VALUES (auth.uid(),'ai_provider_delete',_id::text,_reason);
END $$;
REVOKE ALL ON FUNCTION public.admin_ai_provider_delete(uuid,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_ai_provider_delete(uuid,text) TO authenticated;

CREATE FUNCTION public.admin_teacher_set_provider(_agent uuid, _provider uuid, _model text, _reason text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.admin_require('providers');
  IF length(trim(coalesce(_reason,''))) < 5 THEN RAISE EXCEPTION 'Justificación requerida'; END IF;
  UPDATE public.ai_teacher_agents SET provider_id=_provider, model=nullif(_model,''), updated_by=auth.uid(), updated_at=now() WHERE id=_agent;
  IF NOT FOUND THEN RAISE EXCEPTION 'Profesor no encontrado'; END IF;
  INSERT INTO public.admin_audit(actor_id,action,resource,reason) VALUES (auth.uid(),'teacher_provider',_agent::text,_reason);
END $$;
REVOKE ALL ON FUNCTION public.admin_teacher_set_provider(uuid,uuid,text,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_teacher_set_provider(uuid,uuid,text,text) TO authenticated;