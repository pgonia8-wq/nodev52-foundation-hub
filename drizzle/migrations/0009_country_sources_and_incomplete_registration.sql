CREATE TABLE public.subject_source_references (
 subject_id uuid NOT NULL REFERENCES public.subjects(id),
 source_id uuid NOT NULL REFERENCES public.content_sources(id),
 country text CHECK (country IN ('AR','CL','BR','CO','SV','MX')),
 PRIMARY KEY(subject_id,source_id)
);
GRANT SELECT ON public.subject_source_references TO authenticated;
GRANT ALL ON public.subject_source_references TO service_role;
ALTER TABLE public.subject_source_references ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read references of visible subjects" ON public.subject_source_references FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.subjects s WHERE s.id=subject_id));
INSERT INTO public.subject_source_references(subject_id,source_id,country)
SELECT s.id,c.id,CASE c.country WHEN 'Argentina' THEN 'AR' WHEN 'Chile' THEN 'CL' WHEN 'Brasil' THEN 'BR' WHEN 'Colombia' THEN 'CO' WHEN 'El Salvador' THEN 'SV' WHEN 'México' THEN 'MX' END
FROM public.subjects s JOIN public.content_sources c ON c.id=s.source_id;
COMMENT ON COLUMN public.subjects.source_id IS 'DEPRECATED: legacy single provenance pointer; use subject_source_references and exact country matches for national sources. Never substitute foreign or unassigned references.';
CREATE OR REPLACE FUNCTION public.lock_account_type() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
 IF new.account_type IS DISTINCT FROM old.account_type THEN
  IF current_setting('app.onboarding',true) IS DISTINCT FROM 'on' THEN RAISE EXCEPTION 'account_type must be set through onboarding'; END IF;
  IF old.account_type IS NOT NULL AND (EXISTS(SELECT 1 FROM public.student_profiles WHERE created_by=old.id OR owner_user_id=old.id) OR EXISTS(SELECT 1 FROM public.guardian_relationships WHERE guardian_id=old.id)) THEN RAISE EXCEPTION 'account_type cannot change after student registration'; END IF;
 END IF;
 new.updated_at=now(); RETURN new;
END $$;
CREATE OR REPLACE FUNCTION public.complete_onboarding(_type public.account_type,_name text,_country text,_locale text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE previous public.account_type;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'unauthenticated'; END IF;
 IF _type IS NULL OR trim(coalesce(_name,''))='' OR _country NOT IN ('AR','CL','BR','CO','SV','MX') OR _country IS NULL THEN RAISE EXCEPTION 'invalid account details'; END IF;
 SELECT account_type INTO previous FROM public.profiles WHERE id=auth.uid() FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'profile not found'; END IF;
 PERFORM set_config('app.onboarding','on',true);
 UPDATE public.profiles SET account_type=_type,display_name=_name,country=_country,locale=_locale,
 onboarded=(_type='guardian' OR EXISTS(SELECT 1 FROM public.student_profiles WHERE owner_user_id=auth.uid())) WHERE id=auth.uid();
 IF previous IS DISTINCT FROM _type THEN
  DELETE FROM public.user_roles WHERE user_id=auth.uid() AND role IN ('student','guardian');
 END IF;
 INSERT INTO public.user_roles(user_id,role) VALUES(auth.uid(),CASE WHEN _type='guardian' THEN 'guardian'::public.app_role ELSE 'student'::public.app_role END) ON CONFLICT DO NOTHING;
 INSERT INTO public.notification_prefs(user_id) VALUES(auth.uid()) ON CONFLICT DO NOTHING;
 IF NOT EXISTS(SELECT 1 FROM public.consents WHERE user_id=auth.uid() AND kind='terms' AND version='v1' AND granted) THEN
 INSERT INTO public.consents(user_id,kind,version,granted) VALUES(auth.uid(),'terms','v1',true);
 END IF;
 PERFORM public.audit('onboarding.completed','profile:'||auth.uid(),_type::text);
END $$;
CREATE OR REPLACE FUNCTION public.student_registration_account_guard() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE kind public.account_type;
BEGIN
 SELECT account_type INTO kind FROM public.profiles WHERE id=new.created_by FOR UPDATE;
 IF (new.is_minor AND (kind IS DISTINCT FROM 'guardian' OR NOT public.has_role(new.created_by,'guardian'))) OR (NOT new.is_minor AND (kind IS DISTINCT FROM 'adult' OR NOT public.has_role(new.created_by,'student'))) THEN RAISE EXCEPTION 'account type does not match student registration'; END IF;
 RETURN new;
END $$;
CREATE TRIGGER student_registration_account_guard BEFORE INSERT ON public.student_profiles FOR EACH ROW EXECUTE FUNCTION public.student_registration_account_guard();
CREATE OR REPLACE FUNCTION public.student_registration_finished() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF new.owner_user_id IS NOT NULL THEN UPDATE public.profiles SET onboarded=true WHERE id=new.owner_user_id; END IF;
 RETURN new;
END $$;
CREATE TRIGGER student_registration_finished AFTER INSERT ON public.student_profiles FOR EACH ROW EXECUTE FUNCTION public.student_registration_finished();
REVOKE ALL ON FUNCTION public.complete_onboarding(public.account_type,text,text,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.complete_onboarding(public.account_type,text,text,text) TO authenticated;
REVOKE ALL ON FUNCTION public.student_registration_account_guard(),public.student_registration_finished() FROM PUBLIC,anon,authenticated;