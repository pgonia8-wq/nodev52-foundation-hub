alter table public.assessments add column answer_key jsonb;
revoke select on public.assessments from authenticated;
grant select (id, student_id, subject_stable_key, kind, target_grade, rubric_version, status, result, period_start, scored_at, created_at, instrument, grader_agreement) on public.assessments to authenticated;
comment on column public.assessments.answer_key is 'Criterios de corrección; solo servidor (sin permiso de lectura para usuarios).';