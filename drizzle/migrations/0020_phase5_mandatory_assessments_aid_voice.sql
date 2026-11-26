ALTER TABLE public.assessments ADD COLUMN IF NOT EXISTS hints jsonb NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE public.assessments ADD COLUMN IF NOT EXISTS mandatory boolean NOT NULL DEFAULT true;
ALTER TABLE public.assessment_evidence ADD COLUMN IF NOT EXISTS aid_source text CHECK (aid_source IN ('ia','adulto'));
ALTER TABLE public.assessment_evidence ADD COLUMN IF NOT EXISTS aid_marked_by uuid;
COMMENT ON COLUMN public.assessments.hints IS 'Pistas dadas por la IA por pregunta; el servidor marca la ayuda, nunca el alumno.';