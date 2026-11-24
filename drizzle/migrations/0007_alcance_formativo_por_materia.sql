create table public.subject_scope_config (
  subject_id uuid primary key references public.subjects(id) on delete cascade,
  requires_warning boolean not null default false,
  warning_text text,
  modalities text[] not null default '{}',
  external_practice_competencies text,
  supervision_requirements text,
  review_status text not null default 'propuesta' check (review_status in ('propuesta','aprobada')),
  updated_by uuid,
  updated_at timestamptz not null default now(),
  check (modalities <@ array['conceptual','ejercicios','casos','practicas_aprendizaje','interactivos','practica_presencial','validacion_externa']::text[])
);
create table public.subject_scope_events (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null,
  actor_id uuid,
  before jsonb,
  after jsonb,
  created_at timestamptz not null default now()
);
grant select on public.subject_scope_config to authenticated;
grant insert, update on public.subject_scope_config to authenticated;
grant select on public.subject_scope_events to authenticated;
grant all on public.subject_scope_config, public.subject_scope_events to service_role;
alter table public.subject_scope_config enable row level security;
alter table public.subject_scope_events enable row level security;
create policy "readable" on public.subject_scope_config for select to authenticated using (true);
create policy "staff insert" on public.subject_scope_config for insert to authenticated with check (public.has_role(auth.uid(),'owner') or public.has_role(auth.uid(),'employee'));
create policy "staff update" on public.subject_scope_config for update to authenticated using (public.has_role(auth.uid(),'owner') or public.has_role(auth.uid(),'employee')) with check (public.has_role(auth.uid(),'owner') or public.has_role(auth.uid(),'employee'));
create policy "staff read" on public.subject_scope_events for select to authenticated using (public.has_role(auth.uid(),'owner') or public.has_role(auth.uid(),'employee'));

create or replace function public.subject_scope_audit() returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.updated_by := auth.uid(); new.updated_at := now();
  insert into public.subject_scope_events(subject_id, actor_id, before, after)
  values (new.subject_id, auth.uid(), case when tg_op='UPDATE' then to_jsonb(old) end, to_jsonb(new));
  return new;
end $$;
create trigger subject_scope_audit before insert or update on public.subject_scope_config for each row execute function public.subject_scope_audit();

with v(name, warn, mods) as (values
('Anatomía humana',false,'conceptual,ejercicios,interactivos'),('Anatomía y fisiología',false,'conceptual,ejercicios,interactivos'),
('Biología celular',false,'conceptual,ejercicios'),('Biología y conducta',false,'conceptual,ejercicios'),('Bioquímica',false,'conceptual,ejercicios'),
('Bioquímica básica',false,'conceptual,ejercicios'),('Calidad asistencial',false,'conceptual,casos'),
('Cirugía: fundamentos',true,'conceptual,casos,interactivos,practica_presencial,validacion_externa'),
('Clínica jurídica simulada',true,'conceptual,casos,practicas_aprendizaje,interactivos,practica_presencial,validacion_externa'),
('Comunicación terapéutica',true,'conceptual,casos,practicas_aprendizaje,interactivos,practica_presencial'),
('Continuidad del cuidado',true,'conceptual,casos,practica_presencial'),('Control de infecciones',true,'conceptual,casos,ejercicios,practica_presencial'),
('Cuidados críticos: fundamentos',true,'conceptual,casos,interactivos,practica_presencial,validacion_externa'),
('Dermatología',true,'conceptual,casos,practica_presencial'),('Diagnóstico diferencial en casos simulados',true,'conceptual,casos,interactivos,practica_presencial,validacion_externa'),
('Diseño de programas preventivos',false,'conceptual,casos,practicas_aprendizaje'),('Educación para la salud',false,'conceptual,casos,practicas_aprendizaje'),
('Embriología',false,'conceptual,ejercicios'),('Endocrinología',true,'conceptual,casos,practica_presencial'),
('Enfermería comunitaria',true,'conceptual,casos,practica_presencial'),('Enfermería del adulto',true,'conceptual,casos,interactivos,practica_presencial,validacion_externa'),
('Enfermería en salud mental',true,'conceptual,casos,practica_presencial,validacion_externa'),('Enfermería geriátrica',true,'conceptual,casos,practica_presencial'),
('Enfermería materno-perinatal',true,'conceptual,casos,practica_presencial,validacion_externa'),('Enfermería pediátrica',true,'conceptual,casos,practica_presencial,validacion_externa'),
('Entrevista psicológica',true,'conceptual,casos,practicas_aprendizaje,interactivos,practica_presencial'),
('Ética y bioética',false,'conceptual,casos'),('Ética y legislación profesional',false,'conceptual,casos'),('Ética y legislación sanitaria',false,'conceptual,casos'),
('Evaluación de instrumentos',false,'conceptual,ejercicios,casos'),('Evaluación psicológica: fundamentos',true,'conceptual,ejercicios,casos,practica_presencial,validacion_externa'),
('Farmacología general',false,'conceptual,ejercicios,casos'),('Farmacología para enfermería',true,'conceptual,ejercicios,casos,practica_presencial'),
('Física biomédica',false,'conceptual,ejercicios'),('Fisiología',false,'conceptual,ejercicios,interactivos'),
('Formulación de casos simulados',true,'conceptual,casos,interactivos,practica_presencial'),
('Fundamentos de enfermería',true,'conceptual,casos,practicas_aprendizaje,practica_presencial'),
('Gastroenterología',true,'conceptual,casos,practica_presencial'),('Genética',false,'conceptual,ejercicios'),('Geriatría',true,'conceptual,casos,practica_presencial'),
('Gestión de servicios de enfermería',false,'conceptual,casos,ejercicios'),('Ginecología y obstetricia: teoría',true,'conceptual,casos,practica_presencial,validacion_externa'),
('Hematología',true,'conceptual,casos,practica_presencial'),('Histología',false,'conceptual,ejercicios,interactivos'),
('Historia y sistemas psicológicos',false,'conceptual'),('Historia y teorías de enfermería',false,'conceptual'),
('Infectología',true,'conceptual,casos,practica_presencial'),('Inmunología',false,'conceptual,ejercicios'),
('Integración clínico-patológica',false,'conceptual,casos'),('Intervenciones basadas en evidencia: teoría',true,'conceptual,casos,practica_presencial,validacion_externa'),
('Introducción a la Psicología',false,'conceptual'),('Investigación en enfermería',false,'conceptual,ejercicios,practicas_aprendizaje'),
('Lectura crítica de evidencia',false,'conceptual,ejercicios'),('Lectura crítica de investigación',false,'conceptual,ejercicios'),
('Litigación y argumentación oral simulada',true,'conceptual,casos,practicas_aprendizaje,interactivos,validacion_externa'),
('Medicina basada en evidencia',false,'conceptual,ejercicios,casos'),('Medicina cardiovascular',true,'conceptual,casos,practica_presencial'),
('Medicina familiar y comunitaria',true,'conceptual,casos,practica_presencial'),('Métodos de investigación',false,'conceptual,ejercicios'),
('Microbiología',false,'conceptual,ejercicios'),('Nefrología',true,'conceptual,casos,practica_presencial'),('Neumología',true,'conceptual,casos,practica_presencial'),
('Neurociencias',false,'conceptual,ejercicios'),('Neurología',true,'conceptual,casos,practica_presencial'),
('Neuropsicología: fundamentos',true,'conceptual,casos,practica_presencial,validacion_externa'),('Nutrición',false,'conceptual,ejercicios,casos'),
('Nutrición humana',false,'conceptual,ejercicios,casos'),('Oncología: fundamentos',true,'conceptual,casos,practica_presencial'),
('Parasitología',false,'conceptual,ejercicios'),('Patología general',false,'conceptual,casos'),('Pediatría: teoría',true,'conceptual,casos,practica_presencial'),
('Planes de cuidado basados en casos simulados',true,'conceptual,casos,interactivos,practica_presencial'),
('Proceso de atención de enfermería',true,'conceptual,casos,practica_presencial'),('Procesos psicológicos básicos',false,'conceptual,ejercicios'),
('Proyecto de investigación',false,'conceptual,practicas_aprendizaje'),('Psicología aplicada',false,'conceptual,casos'),
('Psicología clínica: modelos teóricos',true,'conceptual,casos,validacion_externa'),('Psicología cognitiva',false,'conceptual,ejercicios'),
('Psicología comunitaria',false,'conceptual,casos'),('Psicología de la personalidad',false,'conceptual,casos'),('Psicología de la salud',false,'conceptual,casos'),
('Psicología del desarrollo I',false,'conceptual,casos'),('Psicología del desarrollo II',false,'conceptual,casos'),('Psicología educativa',false,'conceptual,casos'),
('Psicología experimental',false,'conceptual,ejercicios,practicas_aprendizaje'),('Psicología jurídica',false,'conceptual,casos'),
('Psicología organizacional',false,'conceptual,casos'),('Psicología social',false,'conceptual,casos'),('Psicometría',false,'conceptual,ejercicios'),
('Psicopatología descriptiva',false,'conceptual,casos'),('Psiquiatría: fundamentos',true,'conceptual,casos,practica_presencial,validacion_externa'),
('Química general y orgánica',false,'conceptual,ejercicios'),('Reumatología',true,'conceptual,casos,practica_presencial'),
('Salud pública',false,'conceptual,ejercicios,casos'),('Salud y sociedad',false,'conceptual,casos'),
('Seguridad del paciente',true,'conceptual,casos,practica_presencial'),('Seminario de integración',false,'conceptual,casos'),
('Semiología: fundamentos',true,'conceptual,casos,interactivos,practica_presencial,validacion_externa'),
('Urgencias: fundamentos',true,'conceptual,casos,interactivos,practica_presencial,validacion_externa'),
('Urgencias: reconocimiento y teoría',true,'conceptual,casos,interactivos,practica_presencial,validacion_externa'),
('Valoración de enfermería',true,'conceptual,casos,practica_presencial')
)
insert into public.subject_scope_config(subject_id, requires_warning, modalities)
select s.id, v.warn, string_to_array(v.mods, ',') from v join public.subjects s on s.name = v.name and s.version = 1 and s.level = 'universidad'
on conflict (subject_id) do nothing;

comment on column public.subjects.practice_mode is 'DEPRECATED: replaced by subject_scope_config; never shown to students';