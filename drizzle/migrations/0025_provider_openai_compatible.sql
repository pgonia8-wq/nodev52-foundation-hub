ALTER TABLE public.admin_provider_config
 ADD COLUMN kind text NOT NULL DEFAULT 'lovable' CHECK (kind IN ('lovable','openai','openai_compatible')),
 ADD COLUMN base_url text, ADD COLUMN deployment text, ADD COLUMN api_version text;
ALTER TABLE public.admin_provider_config DROP CONSTRAINT IF EXISTS admin_provider_config_teacher_model_check;
CREATE FUNCTION public.admin_provider_configure(_kind text,_model text,_base_url text,_deployment text,_api_version text,_enabled boolean,_reason text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
 PERFORM public.admin_require('providers'); IF length(trim(_reason))<5 THEN RAISE EXCEPTION 'Justificación requerida'; END IF;
 IF _kind NOT IN ('lovable','openai','openai_compatible') THEN RAISE EXCEPTION 'Tipo de proveedor inválido'; END IF;
 IF _model IS NULL OR length(trim(_model)) NOT BETWEEN 1 AND 120 OR _model !~ '^[A-Za-z0-9._:/@-]+$' THEN RAISE EXCEPTION 'Modelo inválido'; END IF;
 IF _kind='openai_compatible' AND (_base_url IS NULL OR _base_url !~ '^https://[^\s]+$' OR length(_base_url)>500) THEN RAISE EXCEPTION 'URL base debe empezar con https://'; END IF;
 IF coalesce(_deployment,'') !~ '^[A-Za-z0-9._-]{0,120}$' OR coalesce(_api_version,'') !~ '^[A-Za-z0-9._-]{0,40}$' THEN RAISE EXCEPTION 'Deployment o versión inválidos'; END IF;
 INSERT INTO public.admin_provider_config(provider,kind,teacher_model,base_url,deployment,api_version,enabled,updated_by)
 VALUES('lovable',_kind,_model,CASE WHEN _kind='openai_compatible' THEN _base_url END,nullif(_deployment,''),nullif(_api_version,''),_enabled,auth.uid())
 ON CONFLICT(provider) DO UPDATE SET kind=EXCLUDED.kind,teacher_model=EXCLUDED.teacher_model,base_url=EXCLUDED.base_url,deployment=EXCLUDED.deployment,api_version=EXCLUDED.api_version,enabled=EXCLUDED.enabled,updated_by=auth.uid(),updated_at=now();
 INSERT INTO public.admin_audit(actor_id,action,resource,reason) VALUES(auth.uid(),'provider_config',_kind||':'||_model,_reason);
END $$;
REVOKE ALL ON FUNCTION public.admin_provider_configure(text,text,text,text,text,boolean,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.admin_provider_configure(text,text,text,text,text,boolean,text) TO authenticated;