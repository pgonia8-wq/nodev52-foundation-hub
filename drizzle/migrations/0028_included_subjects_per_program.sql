
ALTER TABLE public.commercial_bundle_settings ADD COLUMN included_by_program jsonb NOT NULL DEFAULT '{"basic":2,"intermediate_1":1,"intermediate_2":2,"intensive_1":1,"intensive_2":2,"intensive_3":3}'::jsonb;
COMMENT ON COLUMN public.commercial_bundle_settings.included_subjects IS 'DEPRECATED: replaced by included_by_program';

CREATE OR REPLACE FUNCTION public.bundle_program_save(_program text, _included int, _reason text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$ DECLARE prev jsonb;
BEGIN
 PERFORM public.admin_require('subscriptions');
 IF char_length(coalesce(trim(_reason),'')) < 5 THEN RAISE EXCEPTION 'Justificación obligatoria'; END IF;
 IF _program <> ALL (ARRAY['basic','intermediate_1','intermediate_2','intensive_1','intensive_2','intensive_3']) THEN RAISE EXCEPTION 'Programa no válido'; END IF;
 IF _included < 1 OR _included > 10 THEN RAISE EXCEPTION 'Entre 1 y 10 materias'; END IF;
 SELECT included_by_program INTO prev FROM public.commercial_bundle_settings WHERE id=1;
 UPDATE public.commercial_bundle_settings SET included_by_program = included_by_program || jsonb_build_object(_program, _included), updated_by=auth.uid(), updated_at=now() WHERE id=1;
 PERFORM public.audit('bundle_program_save', _program, json_build_object('anterior',prev->_program,'nuevo',_included,'motivo',_reason)::text);
END $$;
GRANT EXECUTE ON FUNCTION public.bundle_program_save(text,int,text) TO authenticated;
