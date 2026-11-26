alter table public.assessments add column instrument jsonb;
alter table public.assessments add column grader_agreement numeric;
comment on column public.assessments.instrument is 'Preguntas generadas por el motor; las claves de corrección nunca se envían al cliente.';