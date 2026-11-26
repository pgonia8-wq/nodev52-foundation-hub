create table public.assessment_rubrics (
  version text primary key,
  params jsonb not null,
  status text not null default 'draft' check (status in ('draft','approved','retired')),
  approved_at timestamptz,
  created_at timestamptz not null default now()
);
create table public.assessments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.student_profiles(id) on delete cascade,
  subject_stable_key text not null,
  kind text not null check (kind in ('diagnostic','weekly','monthly','semester','annual')),
  target_grade int,
  rubric_version text not null references public.assessment_rubrics(version),
  status text not null default 'open' check (status in ('open','scored')),
  result jsonb,
  period_start date not null default current_date,
  scored_at timestamptz,
  created_at timestamptz not null default now()
);
create index assessments_student_idx on public.assessments(student_id, subject_stable_key, created_at desc);
create table public.assessment_evidence (
  id uuid primary key default gen_random_uuid(),
  assessment_id uuid not null references public.assessments(id) on delete cascade,
  student_id uuid not null references public.student_profiles(id) on delete cascade,
  competency text not null,
  kind text not null check (kind in ('taught','practiced','demonstrated','retained','applied')),
  score numeric not null check (score between 0 and 1),
  aided boolean not null default false,
  novel boolean not null default false,
  delayed_days int not null default 0 check (delayed_days >= 0),
  attempts int not null default 1 check (attempts >= 1),
  modality text not null default 'text',
  difficulty smallint check (difficulty between 1 and 5),
  created_at timestamptz not null default now()
);
create index assessment_evidence_idx on public.assessment_evidence(assessment_id);
grant select on public.assessment_rubrics, public.assessments, public.assessment_evidence to authenticated;
grant all on public.assessment_rubrics, public.assessments, public.assessment_evidence to service_role;
alter table public.assessment_rubrics enable row level security;
alter table public.assessments enable row level security;
alter table public.assessment_evidence enable row level security;
create policy "rubrics readable" on public.assessment_rubrics for select to authenticated using (true);
create policy "assessments by student access" on public.assessments for select to authenticated using (public.can_access_student(student_id, auth.uid()));
create policy "evidence by student access" on public.assessment_evidence for select to authenticated using (public.can_access_student(student_id, auth.uid()));
create or replace function public.guard_scored_assessment() returns trigger language plpgsql set search_path = public as $$
begin
  if old.status = 'scored' then raise exception 'evaluacion_cerrada'; end if;
  return new;
end $$;
create trigger assessments_immutable before update or delete on public.assessments for each row execute function public.guard_scored_assessment();
comment on table public.assessments is 'Fase 5: evaluaciones del motor independiente; escritura solo por servidor; resultado inmutable tras puntuar.';