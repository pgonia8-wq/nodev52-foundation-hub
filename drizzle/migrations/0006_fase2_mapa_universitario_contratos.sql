alter table public.programs add column purpose text, add column special_limits text;
alter table public.subjects add column practice_mode text not null default 'standard' check (practice_mode in ('standard','theoretical_simulated'));

create table public.program_subjects (
  program_id uuid not null references public.programs(id) on delete cascade,
  subject_id uuid not null references public.subjects(id),
  stage text not null,
  position int not null,
  primary key (program_id, subject_id)
);

create table public.subject_aliases (
  id uuid primary key default gen_random_uuid(),
  subject_stable_key text not null,
  country text not null check (country in ('AR','CL','BR','CO','SV','MX')),
  locale text not null check (locale in ('es','pt-BR')),
  alias text not null,
  unique (subject_stable_key, country)
);

create table public.subject_contracts (
  id uuid primary key default gen_random_uuid(),
  subject_stable_key text not null,
  version int not null default 1,
  status public.editorial_status not null default 'draft',
  fields jsonb not null default '{}'::jsonb,
  source_id uuid references public.content_sources(id),
  created_at timestamptz not null default now(),
  unique (subject_stable_key, version)
);

grant select on public.program_subjects, public.subject_aliases, public.subject_contracts to authenticated;
grant all on public.program_subjects, public.subject_aliases, public.subject_contracts to service_role;
alter table public.program_subjects enable row level security;
alter table public.subject_aliases enable row level security;
alter table public.subject_contracts enable row level security;
create policy "via program" on public.program_subjects for select to authenticated using (exists (select 1 from public.programs p where p.id = program_id));
create policy "readable" on public.subject_aliases for select to authenticated using (true);
create policy "published or staff" on public.subject_contracts for select to authenticated using (status = 'published' or public.has_role(auth.uid(),'owner') or public.has_role(auth.uid(),'employee'));

create or replace function public.contract_guard() returns trigger language plpgsql security definer set search_path = public as $$
declare req text[] := array['SUBJECT_ID','NOMBRE_CANONICO','PROPOSITO','ALCANCE','LIMITES','RESULTADOS_DE_APRENDIZAJE','UNIDADES_Y_SUBTEMAS','PRERREQUISITOS','FUENTES_Y_JURISDICCION','INSTRUMENTOS_DE_EVALUACION','RUBRICA_1_A_10','EVIDENCIAS_REQUERIDAS','REGLAS_DE_RECUPERACION_PUNTUAL','RESTRICCIONES_PROFESIONALES','CRITERIOS_DE_FINALIZACION']; k text;
begin
  if new.status is distinct from old.status then
    if not (old.status, new.status) in (('draft','in_review'),('in_review','draft'),('in_review','approved'),('approved','published'),('published','retired'),('approved','retired'),('draft','retired')) then
      raise exception 'invalid editorial transition % -> %', old.status, new.status; end if;
    if new.status = 'published' then
      foreach k in array req loop
        if coalesce(new.fields->>k,'') = '' then raise exception 'contract field % required to publish', k; end if;
      end loop;
    end if;
    insert into public.editorial_events(entity, entity_id, from_status, to_status, actor_id) values ('subject_contracts', new.id, old.status, new.status, auth.uid());
  end if;
  if old.status = 'published' and new.fields is distinct from old.fields then raise exception 'published contract is immutable; create a new version'; end if;
  return new;
end $$;
create trigger contract_guard before update on public.subject_contracts for each row execute function public.contract_guard();