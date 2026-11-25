CREATE OR REPLACE FUNCTION public.validate_reference_country() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
DECLARE expected text;
BEGIN
 SELECT CASE country WHEN 'Argentina' THEN 'AR' WHEN 'Chile' THEN 'CL' WHEN 'Brasil' THEN 'BR' WHEN 'Colombia' THEN 'CO' WHEN 'El Salvador' THEN 'SV' WHEN 'México' THEN 'MX' END INTO expected FROM public.content_sources WHERE id=new.source_id;
 IF new.country IS NOT NULL AND new.country IS DISTINCT FROM expected THEN RAISE EXCEPTION 'source country does not match documented provenance'; END IF;
 new.country=expected; RETURN new;
END $$;
CREATE TRIGGER validate_reference_country BEFORE INSERT OR UPDATE ON public.subject_source_references FOR EACH ROW EXECUTE FUNCTION public.validate_reference_country();
REVOKE ALL ON FUNCTION public.validate_reference_country() FROM PUBLIC,anon,authenticated;