
CREATE TABLE public.superuser_access (
  user_id uuid PRIMARY KEY,
  granted_by uuid,
  reason text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.superuser_access TO authenticated;
GRANT ALL ON public.superuser_access TO service_role;
ALTER TABLE public.superuser_access ENABLE ROW LEVEL SECURITY;
CREATE POLICY superuser_read_own ON public.superuser_access FOR SELECT TO authenticated USING (user_id = auth.uid());

CREATE OR REPLACE FUNCTION public.is_superuser(_user uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT EXISTS(SELECT 1 FROM public.superuser_access WHERE user_id = _user) $$;
GRANT EXECUTE ON FUNCTION public.is_superuser(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.subject_matches_grade(_subject text, _level public.edu_level, _grade text) RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path = public
AS $$ SELECT _level = 'universidad' OR substring(_subject from '-(\d+)$') IS NULL OR nullif(substring(coalesce(_grade,'') from '\d+'), '') IS NULL
  OR substring(_subject from '-(\d+)$')::int = substring(_grade from '\d+')::int $$;

CREATE OR REPLACE FUNCTION public.select_student_subject(_student uuid, _subject text, _selected boolean)
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE st public.student_profiles; tl public.edu_level; su boolean;
BEGIN
 IF auth.uid() IS NULL OR NOT public.can_access_student(_student,auth.uid()) THEN RAISE EXCEPTION 'No autorizado'; END IF;
 SELECT * INTO st FROM public.student_profiles WHERE id=_student FOR UPDATE;
 su := public.is_superuser(auth.uid());
 IF _selected THEN
  SELECT level INTO tl FROM public.subjects WHERE stable_key=_subject AND status='published' ORDER BY version DESC LIMIT 1;
  IF tl IS NULL THEN RAISE EXCEPTION 'Materia no publicada'; END IF;
  IF NOT su AND (st.level IS DISTINCT FROM tl OR NOT public.subject_matches_grade(_subject, st.level, st.declared_grade)) THEN RAISE EXCEPTION 'Materia fuera del nivel o del año del estudiante'; END IF;
  INSERT INTO public.subject_enrollments(student_id,subject_stable_key,selected_by) VALUES(_student,_subject,auth.uid()) ON CONFLICT DO NOTHING;
 ELSE
  DELETE FROM public.subject_enrollments WHERE student_id=_student AND subject_stable_key=_subject;
 END IF;
 PERFORM public.audit('subject_selection',_student::text,json_build_object('subject',_subject,'selected',_selected)::text);
END $function$;

CREATE OR REPLACE FUNCTION public.ai_session(_student uuid, _subject text, _session uuid DEFAULT NULL::uuid)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE st public.student_profiles; sub public.subjects; cid uuid; sid uuid; mode text; staff boolean; su boolean; prog text; contract_id uuid; choice jsonb;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'no_autenticado'; END IF;
 IF NOT public.can_access_student(_student,auth.uid()) THEN RAISE EXCEPTION 'acceso_denegado'; END IF;
 SELECT * INTO st FROM public.student_profiles WHERE id=_student;
 IF NOT EXISTS(SELECT 1 FROM public.subject_enrollments WHERE student_id=_student AND subject_stable_key=_subject) THEN RAISE EXCEPTION 'no_inscrito'; END IF;
 su := public.is_superuser(auth.uid());
 IF su THEN
  SELECT * INTO sub FROM public.subjects WHERE stable_key=_subject AND status='published' ORDER BY version DESC LIMIT 1;
 ELSE
  SELECT * INTO sub FROM public.subjects WHERE stable_key=_subject AND status='published' AND level=st.level ORDER BY version DESC LIMIT 1;
  IF FOUND AND NOT public.subject_matches_grade(_subject, st.level, st.declared_grade) THEN RAISE EXCEPTION 'materia_no_disponible'; END IF;
 END IF;
 IF NOT FOUND OR sub.id IS NULL THEN RAISE EXCEPTION 'materia_no_disponible'; END IF;
 staff:=public.has_role(auth.uid(),'owner') OR public.has_role(auth.uid(),'employee');
 SELECT sc.id,t.program_code INTO contract_id,prog FROM public.subscription_contracts sc JOIN public.commercial_tariffs t ON t.id=sc.tariff_id WHERE sc.student_id=_student AND sc.subject_stable_key=_subject AND sc.status='active' AND (sc.period_start IS NULL OR sc.period_start<=now()) AND (sc.period_end IS NULL OR sc.period_end>now()) ORDER BY sc.accepted_at DESC LIMIT 1;
 IF contract_id IS NOT NULL THEN mode:='suscripcion'; ELSIF su THEN mode:='acceso_total'; ELSIF staff THEN mode:='prueba_personal'; ELSE RAISE EXCEPTION 'requiere_suscripcion'; END IF;
 SELECT p.choice INTO choice FROM public.student_study_plans p WHERE p.student_id=_student AND p.subject_stable_key=_subject;
 IF choice IS NULL AND NOT staff AND NOT su AND contract_id IS NULL THEN RAISE EXCEPTION 'programa_no_definido'; END IF;
 IF prog IS NULL THEN prog:=CASE choice->>'program' WHEN 'basico' THEN 'basic' WHEN 'intermedio' THEN 'intermediate_'||(choice->>'sessionHours') WHEN 'intensivo' THEN 'intensive_'||(choice->>'dailyHours') ELSE 'intensive_3' END; END IF;
 INSERT INTO public.ai_classrooms(student_id,subject_stable_key) VALUES(_student,_subject) ON CONFLICT(student_id,subject_stable_key) DO UPDATE SET subject_stable_key=EXCLUDED.subject_stable_key RETURNING id INTO cid;
 IF _session IS NOT NULL THEN SELECT id INTO sid FROM public.ai_sessions WHERE id=_session AND classroom_id=cid AND opened_by=auth.uid(); IF sid IS NULL THEN RAISE EXCEPTION 'sesion_ajena'; END IF;
 ELSE INSERT INTO public.ai_sessions(classroom_id,opened_by,access_mode) VALUES(cid,auth.uid(),mode) RETURNING id INTO sid; END IF;
 RETURN jsonb_build_object('classroom_id',cid,'session_id',sid,'access_mode',mode,'superuser',su,'subject_name',sub.name,'level',sub.level,'grade',st.declared_grade,'country',st.country,'locale',st.locale,'program',prog,'contract_id',contract_id,'is_minor',st.is_minor,'age',date_part('year',age(coalesce(st.birth_date,make_date(st.birth_year,1,1)))));
END $function$;

-- Precio por materia adicional (historial inmutable)
CREATE TABLE public.commercial_addon_prices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  country text NOT NULL CHECK (country = ANY (ARRAY['AR','CL','BR','CO','MX','SV'])),
  currency text NOT NULL,
  program_code text NOT NULL CHECK (program_code = ANY (ARRAY['basic','intermediate_1','intermediate_2','intensive_1','intensive_2','intensive_3'])),
  amount_minor bigint NOT NULL CHECK (amount_minor > 0),
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((country='AR' AND currency='ARS') OR (country='CL' AND currency='CLP') OR (country='BR' AND currency='BRL') OR (country='CO' AND currency='COP') OR (country='MX' AND currency='MXN') OR (country='SV' AND currency='USD'))
);
GRANT SELECT ON public.commercial_addon_prices TO anon, authenticated;
GRANT ALL ON public.commercial_addon_prices TO service_role;
ALTER TABLE public.commercial_addon_prices ENABLE ROW LEVEL SECURITY;
CREATE POLICY addon_prices_public_read ON public.commercial_addon_prices FOR SELECT TO anon, authenticated USING (true);
CREATE OR REPLACE FUNCTION public.addon_price_immutable() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$ BEGIN RAISE EXCEPTION 'Los precios adicionales registrados no se modifican; crea uno nuevo'; END $$;
CREATE TRIGGER addon_price_immutable BEFORE UPDATE OR DELETE ON public.commercial_addon_prices FOR EACH ROW EXECUTE FUNCTION public.addon_price_immutable();

CREATE TABLE public.commercial_bundle_settings (
  id smallint PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  included_subjects int NOT NULL DEFAULT 1 CHECK (included_subjects BETWEEN 1 AND 10),
  updated_by uuid,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.commercial_bundle_settings TO anon, authenticated;
GRANT ALL ON public.commercial_bundle_settings TO service_role;
ALTER TABLE public.commercial_bundle_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY bundle_settings_public_read ON public.commercial_bundle_settings FOR SELECT TO anon, authenticated USING (true);
INSERT INTO public.commercial_bundle_settings(id, included_subjects) VALUES (1, 1);

CREATE OR REPLACE FUNCTION public.addon_price_current(_country text) RETURNS SETOF public.commercial_addon_prices LANGUAGE sql STABLE SET search_path = public
AS $$ SELECT DISTINCT ON (program_code) * FROM public.commercial_addon_prices WHERE country=_country ORDER BY program_code, created_at DESC, id DESC $$;
GRANT EXECUTE ON FUNCTION public.addon_price_current(text) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.addon_price_save(_country text, _program text, _amount bigint, _reason text) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$ DECLARE cur text; nid uuid; prev bigint;
BEGIN
 PERFORM public.admin_require('subscriptions');
 IF char_length(coalesce(trim(_reason),'')) < 5 THEN RAISE EXCEPTION 'Justificación obligatoria'; END IF;
 cur := CASE _country WHEN 'AR' THEN 'ARS' WHEN 'CL' THEN 'CLP' WHEN 'BR' THEN 'BRL' WHEN 'CO' THEN 'COP' WHEN 'MX' THEN 'MXN' WHEN 'SV' THEN 'USD' END;
 IF cur IS NULL THEN RAISE EXCEPTION 'País no admitido'; END IF;
 SELECT amount_minor INTO prev FROM public.addon_price_current(_country) WHERE program_code=_program;
 INSERT INTO public.commercial_addon_prices(country,currency,program_code,amount_minor,created_by) VALUES(_country,cur,_program,_amount,auth.uid()) RETURNING id INTO nid;
 PERFORM public.audit('addon_price_save', _country||':'||_program, json_build_object('anterior',prev,'nuevo',_amount,'motivo',_reason)::text);
 RETURN nid;
END $$;
GRANT EXECUTE ON FUNCTION public.addon_price_save(text,text,bigint,text) TO authenticated;

CREATE OR REPLACE FUNCTION public.bundle_settings_save(_included int, _reason text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$ DECLARE prev int;
BEGIN
 PERFORM public.admin_require('subscriptions');
 IF char_length(coalesce(trim(_reason),'')) < 5 THEN RAISE EXCEPTION 'Justificación obligatoria'; END IF;
 SELECT included_subjects INTO prev FROM public.commercial_bundle_settings WHERE id=1;
 UPDATE public.commercial_bundle_settings SET included_subjects=_included, updated_by=auth.uid(), updated_at=now() WHERE id=1;
 PERFORM public.audit('bundle_settings_save','included_subjects', json_build_object('anterior',prev,'nuevo',_included,'motivo',_reason)::text);
END $$;
GRANT EXECUTE ON FUNCTION public.bundle_settings_save(int,text) TO authenticated;

-- Proveedores de pago configurables desde el panel
CREATE TABLE public.payment_providers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(name) BETWEEN 2 AND 120),
  kind text NOT NULL CHECK (kind IN ('stripe','mercadopago')),
  mode text NOT NULL DEFAULT 'test' CHECK (mode IN ('test','live')),
  countries text[] NOT NULL DEFAULT '{}',
  enabled boolean NOT NULL DEFAULT true,
  is_default boolean NOT NULL DEFAULT false,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX payment_providers_one_default ON public.payment_providers ((true)) WHERE is_default;
GRANT SELECT ON public.payment_providers TO authenticated;
GRANT ALL ON public.payment_providers TO service_role;
ALTER TABLE public.payment_providers ENABLE ROW LEVEL SECURITY;
CREATE POLICY payment_providers_staff_read ON public.payment_providers FOR SELECT TO authenticated USING (public.admin_can('subscriptions'));

CREATE TABLE public.payment_provider_keys (
  provider_id uuid PRIMARY KEY REFERENCES public.payment_providers(id) ON DELETE CASCADE,
  ciphertext text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.payment_provider_keys TO service_role;
ALTER TABLE public.payment_provider_keys ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.admin_payment_provider_save(_id uuid, _name text, _kind text, _mode text, _countries text[], _enabled boolean, _is_default boolean, _reason text) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$ DECLARE nid uuid;
BEGIN
 PERFORM public.admin_require('subscriptions');
 IF char_length(coalesce(trim(_reason),'')) < 5 THEN RAISE EXCEPTION 'Justificación obligatoria'; END IF;
 IF EXISTS (SELECT 1 FROM unnest(coalesce(_countries,'{}')) c WHERE c <> ALL (ARRAY['AR','CL','BR','CO','MX','SV'])) THEN RAISE EXCEPTION 'País no admitido'; END IF;
 IF _is_default THEN UPDATE public.payment_providers SET is_default=false WHERE is_default AND id IS DISTINCT FROM _id; END IF;
 IF _id IS NULL THEN
  INSERT INTO public.payment_providers(name,kind,mode,countries,enabled,is_default,created_by) VALUES(trim(_name),_kind,_mode,coalesce(_countries,'{}'),_enabled,_is_default,auth.uid()) RETURNING id INTO nid;
 ELSE
  UPDATE public.payment_providers SET name=trim(_name),kind=_kind,mode=_mode,countries=coalesce(_countries,'{}'),enabled=_enabled,is_default=_is_default,updated_at=now() WHERE id=_id RETURNING id INTO nid;
  IF nid IS NULL THEN RAISE EXCEPTION 'Proveedor no encontrado'; END IF;
 END IF;
 PERFORM public.audit('payment_provider_save', nid::text, json_build_object('tipo',_kind,'modo',_mode,'activo',_enabled,'predeterminado',_is_default,'motivo',_reason)::text);
 RETURN nid;
END $$;
GRANT EXECUTE ON FUNCTION public.admin_payment_provider_save(uuid,text,text,text,text[],boolean,boolean,text) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_payment_provider_delete(_id uuid, _reason text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$ BEGIN
 PERFORM public.admin_require('subscriptions');
 IF char_length(coalesce(trim(_reason),'')) < 5 THEN RAISE EXCEPTION 'Justificación obligatoria'; END IF;
 DELETE FROM public.payment_providers WHERE id=_id;
 PERFORM public.audit('payment_provider_delete', _id::text, _reason);
END $$;
GRANT EXECUTE ON FUNCTION public.admin_payment_provider_delete(uuid,text) TO authenticated;

CREATE OR REPLACE FUNCTION public.payment_options(_country text) RETURNS TABLE(id uuid, name text, kind text, mode text) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT p.id, p.name, p.kind, p.mode FROM public.payment_providers p WHERE p.enabled AND (cardinality(p.countries)=0 OR _country = ANY(p.countries))
  AND EXISTS (SELECT 1 FROM public.payment_provider_keys k WHERE k.provider_id=p.id) ORDER BY p.is_default DESC, p.name $$;
GRANT EXECUTE ON FUNCTION public.payment_options(text) TO authenticated;

-- Órdenes de pago (importes calculados en el servidor)
CREATE TABLE public.checkout_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES public.student_profiles(id),
  created_by uuid NOT NULL,
  provider_id uuid REFERENCES public.payment_providers(id) ON DELETE SET NULL,
  provider_kind text NOT NULL,
  provider_mode text NOT NULL,
  country text NOT NULL,
  currency text NOT NULL,
  program_code text NOT NULL,
  lines jsonb NOT NULL,
  total_minor bigint NOT NULL CHECK (total_minor > 0),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','paid','failed','cancelled')),
  provider_ref text,
  provider_payment_id text,
  created_at timestamptz NOT NULL DEFAULT now(),
  paid_at timestamptz
);
CREATE INDEX checkout_orders_student ON public.checkout_orders(student_id, created_at DESC);
GRANT SELECT ON public.checkout_orders TO authenticated;
GRANT ALL ON public.checkout_orders TO service_role;
ALTER TABLE public.checkout_orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY checkout_orders_read ON public.checkout_orders FOR SELECT TO authenticated USING (public.can_access_student(student_id, auth.uid()) OR public.admin_can('subscriptions'));
