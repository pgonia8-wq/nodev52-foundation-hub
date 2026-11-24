create type public.editorial_status as enum ('draft','in_review','approved','published','retired');

create table public.curriculum_packages (
  id uuid primary key default gen_random_uuid(),
  code text not null,
  scope text not null check (scope in ('international','national')),
  country text check (country in ('AR','CL','BR','CO','SV','MX')),
  locale text not null check (locale in ('es','pt-BR')),
  version text not null,
  status public.editorial_status not null default 'draft',
  created_at timestamptz not null default now(),
  unique (code, version),
  check ((scope = 'international') = (country is null))
);

create table public.content_sources (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  url text,
  publisher text,
  is_official boolean not null default false,
  license text not null,
  retrieved_at date not null,
  reviewed_at date,
  country text,
  level public.edu_level,
  created_at timestamptz not null default now()
);

create table public.programs (
  id uuid primary key default gen_random_uuid(),
  stable_key text not null unique,
  kind text not null check (kind in ('career','specialty')),
  name text not null,
  map_complete boolean not null default false,
  map_reviewed boolean not null default false,
  status public.editorial_status not null default 'draft',
  rmdr_ref text,
  created_at timestamptz not null default now()
);

create table public.subjects (
  id uuid primary key default gen_random_uuid(),
  stable_key text not null,
  version int not null default 1,
  package_id uuid references public.curriculum_packages(id),
  program_id uuid references public.programs(id),
  level public.edu_level not null,
  grade text,
  name text not null,
  status public.editorial_status not null default 'draft',
  source_id uuid references public.content_sources(id),
  created_at timestamptz not null default now(),
  unique (stable_key, version)
);

create table public.subject_units (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.subjects(id) on delete cascade,
  position int not null,
  name text not null,
  unique (subject_id, position)
);

create table public.competencies (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.subjects(id) on delete cascade,
  stable_key text not null,
  description text not null,
  unique (subject_id, stable_key)
);

create table public.learning_objectives (
  id uuid primary key default gen_random_uuid(),
  unit_id uuid not null references public.subject_units(id) on delete cascade,
  competency_id uuid references public.competencies(id),
  description text not null
);

create table public.subject_prerequisites (
  subject_id uuid not null references public.subjects(id) on delete cascade,
  requires_subject_id uuid not null references public.subjects(id),
  primary key (subject_id, requires_subject_id),
  check (subject_id <> requires_subject_id)
);

create table public.term_variants (
  id uuid primary key default gen_random_uuid(),
  term_key text not null,
  country text not null check (country in ('AR','CL','BR','CO','SV','MX')),
  locale text not null check (locale in ('es','pt-BR')),
  label text not null,
  unique (term_key, country)
);

create table public.editorial_events (
  id uuid primary key default gen_random_uuid(),
  entity text not null,
  entity_id uuid not null,
  from_status public.editorial_status,
  to_status public.editorial_status not null,
  actor_id uuid,
  note text,
  created_at timestamptz not null default now()
);

grant select on public.curriculum_packages, public.content_sources, public.programs, public.subjects, public.subject_units, public.competencies, public.learning_objectives, public.subject_prerequisites, public.term_variants to authenticated;
grant select on public.editorial_events to authenticated;
grant all on public.curriculum_packages, public.content_sources, public.programs, public.subjects, public.subject_units, public.competencies, public.learning_objectives, public.subject_prerequisites, public.term_variants, public.editorial_events to service_role;

alter table public.curriculum_packages enable row level security;
alter table public.content_sources enable row level security;
alter table public.programs enable row level security;
alter table public.subjects enable row level security;
alter table public.subject_units enable row level security;
alter table public.competencies enable row level security;
alter table public.learning_objectives enable row level security;
alter table public.subject_prerequisites enable row level security;
alter table public.term_variants enable row level security;
alter table public.editorial_events enable row level security;

create policy "published or staff" on public.curriculum_packages for select to authenticated using (status = 'published' or public.has_role(auth.uid(),'owner') or public.has_role(auth.uid(),'employee'));
create policy "published or staff" on public.programs for select to authenticated using (status = 'published' or public.has_role(auth.uid(),'owner') or public.has_role(auth.uid(),'employee'));
create policy "published or staff" on public.subjects for select to authenticated using (status = 'published' or public.has_role(auth.uid(),'owner') or public.has_role(auth.uid(),'employee'));
create policy "via subject" on public.subject_units for select to authenticated using (exists (select 1 from public.subjects s where s.id = subject_id));
create policy "via subject" on public.competencies for select to authenticated using (exists (select 1 from public.subjects s where s.id = subject_id));
create policy "via unit" on public.learning_objectives for select to authenticated using (exists (select 1 from public.subject_units u where u.id = unit_id));
create policy "via subject" on public.subject_prerequisites for select to authenticated using (exists (select 1 from public.subjects s where s.id = subject_id));
create policy "readable" on public.term_variants for select to authenticated using (true);
create policy "readable" on public.content_sources for select to authenticated using (true);
create policy "staff" on public.editorial_events for select to authenticated using (public.has_role(auth.uid(),'owner') or public.has_role(auth.uid(),'employee'));

-- editorial workflow guard
create or replace function public.editorial_guard() returns trigger language plpgsql security definer set search_path = public as $$
declare ok boolean;
begin
  if tg_op = 'UPDATE' and new.status is distinct from old.status then
    ok := (old.status, new.status) in (('draft','in_review'),('in_review','draft'),('in_review','approved'),('approved','published'),('published','retired'),('approved','retired'),('draft','retired'));
    if not ok then raise exception 'invalid editorial transition % -> %', old.status, new.status; end if;
    if tg_table_name = 'programs' and new.status = 'published' and not (new.map_complete and new.map_reviewed) then
      raise exception 'program cannot be published without a complete reviewed map';
    end if;
    if tg_table_name = 'subjects' and new.status = 'published' and new.source_id is null then
      raise exception 'subject cannot be published without a traceable source';
    end if;
    if tg_table_name = 'subjects' and new.status = 'published' and not exists (select 1 from public.competencies c where c.subject_id = new.id) then
      raise exception 'subject cannot be published without competencies';
    end if;
    insert into public.editorial_events(entity, entity_id, from_status, to_status, actor_id) values (tg_table_name, new.id, old.status, new.status, auth.uid());
  end if;
  if tg_op = 'UPDATE' and old.status = 'published' and tg_table_name = 'subjects' and (new.name, new.level, new.grade, new.source_id) is distinct from (old.name, old.level, old.grade, old.source_id) then
    raise exception 'published subject is immutable; create a new version';
  end if;
  return new;
end $$;
create trigger editorial_guard before update on public.curriculum_packages for each row execute function public.editorial_guard();
create trigger editorial_guard before update on public.programs for each row execute function public.editorial_guard();
create trigger editorial_guard before update on public.subjects for each row execute function public.editorial_guard();

-- prerequisite cycle check
create or replace function public.prereq_no_cycle() returns trigger language plpgsql set search_path = public as $$
begin
  if exists (with recursive r(id) as (select new.requires_subject_id union select p.requires_subject_id from public.subject_prerequisites p join r on p.subject_id = r.id) select 1 from r where id = new.subject_id) then
    raise exception 'prerequisite cycle';
  end if;
  return new;
end $$;
create trigger prereq_no_cycle before insert or update on public.subject_prerequisites for each row execute function public.prereq_no_cycle();