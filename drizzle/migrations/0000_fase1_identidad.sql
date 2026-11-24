
create type public.app_role as enum ('owner','employee','guardian','student');
create type public.account_type as enum ('adult','guardian');
create type public.edu_level as enum ('primaria','secundaria','universidad');
create type public.study_program as enum ('intensivo','intermedio','basico');
create type public.payment_status as enum ('active','past_due','canceled','trial');

create or replace function public.adult_age() returns int language sql immutable as $$ select 18 $$;

-- roles
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  created_at timestamptz not null default now(),
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "own roles readable" on public.user_roles for select to authenticated using (user_id = auth.uid());

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;

-- profiles
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  country text check (country in ('AR','CL','BR','CO','SV','MX')),
  locale text check (locale in ('es','pt-BR')),
  account_type public.account_type,
  onboarded boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, insert, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;
create policy "own profile read" on public.profiles for select to authenticated using (id = auth.uid());
create policy "own profile update" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name) values (new.id, coalesce(new.raw_user_meta_data->>'display_name', new.raw_user_meta_data->>'full_name'));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- prevent changing account_type once set (only via RPC)
create or replace function public.lock_account_type() returns trigger language plpgsql as $$
begin
  if old.account_type is not null and new.account_type is distinct from old.account_type then
    raise exception 'account_type cannot change';
  end if;
  if old.account_type is null and new.account_type is not null and current_setting('app.onboarding', true) is distinct from 'on' then
    raise exception 'account_type must be set through onboarding';
  end if;
  new.updated_at = now();
  return new;
end $$;
create trigger profiles_lock before update on public.profiles for each row execute function public.lock_account_type();

-- students
create table public.student_profiles (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid,
  display_name text not null,
  country text not null check (country in ('AR','CL','BR','CO','SV','MX')),
  locale text not null check (locale in ('es','pt-BR')),
  birth_year int not null,
  level public.edu_level not null,
  declared_grade text not null,
  grade_verified boolean not null default false check (grade_verified = false),
  is_minor boolean not null,
  created_by uuid not null,
  created_at timestamptz not null default now()
);
grant select on public.student_profiles to authenticated;
grant all on public.student_profiles to service_role;
alter table public.student_profiles enable row level security;

create table public.guardian_relationships (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.student_profiles(id) on delete cascade,
  guardian_id uuid not null,
  scope text[] not null default array['reports','manage_subscription'],
  consent_version text not null,
  consent_at timestamptz not null default now(),
  valid_until timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  unique (student_id, guardian_id)
);
grant select on public.guardian_relationships to authenticated;
grant all on public.guardian_relationships to service_role;
alter table public.guardian_relationships enable row level security;

create or replace function public.is_active_guardian(_student uuid, _user uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.guardian_relationships g
    where g.student_id = _student and g.guardian_id = _user and g.revoked_at is null
      and (g.valid_until is null or g.valid_until > now()))
$$;
create or replace function public.can_access_student(_student uuid, _user uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.student_profiles s where s.id = _student and s.owner_user_id = _user)
      or public.is_active_guardian(_student, _user)
$$;

create policy "student visible to owner or guardian" on public.student_profiles for select to authenticated
  using (public.can_access_student(id, auth.uid()));
create policy "guardian sees own relationships" on public.guardian_relationships for select to authenticated
  using (guardian_id = auth.uid() or exists (select 1 from public.student_profiles s where s.id = student_id and s.owner_user_id = auth.uid()));

-- consents (append-only)
create table public.consents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  student_id uuid references public.student_profiles(id) on delete cascade,
  kind text not null,
  version text not null,
  granted boolean not null,
  created_at timestamptz not null default now()
);
grant select, insert on public.consents to authenticated;
grant all on public.consents to service_role;
alter table public.consents enable row level security;
create policy "own consents read" on public.consents for select to authenticated using (user_id = auth.uid());
create policy "own consents insert" on public.consents for insert to authenticated with check (user_id = auth.uid() and (student_id is null or public.can_access_student(student_id, auth.uid())));

-- notification preferences
create table public.notification_prefs (
  user_id uuid primary key,
  transactional boolean not null default true,
  product_updates boolean not null default false,
  updated_at timestamptz not null default now()
);
grant select, insert, update on public.notification_prefs to authenticated;
grant all on public.notification_prefs to service_role;
alter table public.notification_prefs enable row level security;
create policy "own prefs" on public.notification_prefs for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- entitlements (server-written only)
create table public.entitlements (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.student_profiles(id) on delete cascade,
  plan text not null,
  subjects text[] not null default '{}',
  program public.study_program not null,
  valid_from timestamptz not null default now(),
  valid_until timestamptz not null,
  payment_status public.payment_status not null,
  updated_at timestamptz not null default now()
);
grant select on public.entitlements to authenticated;
grant all on public.entitlements to service_role;
alter table public.entitlements enable row level security;
create policy "entitlements readable by owner/guardian" on public.entitlements for select to authenticated
  using (public.can_access_student(student_id, auth.uid()));

create or replace function public.has_subject_entitlement(_student uuid, _subject text)
returns boolean language sql stable security definer set search_path = public as $$
  select public.can_access_student(_student, auth.uid()) and exists (
    select 1 from public.entitlements e where e.student_id = _student and _subject = any(e.subjects)
      and e.payment_status in ('active','trial') and now() between e.valid_from and e.valid_until)
$$;

-- audit (append-only, server-written)
create table public.audit_events (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid,
  role text,
  action text not null,
  resource text not null,
  reason text,
  result text not null default 'ok',
  created_at timestamptz not null default now()
);
grant select on public.audit_events to authenticated;
grant all on public.audit_events to service_role;
alter table public.audit_events enable row level security;
create policy "audit readable by owner/employee" on public.audit_events for select to authenticated
  using (public.has_role(auth.uid(),'owner') or public.has_role(auth.uid(),'employee'));

create or replace function public.audit(_action text, _resource text, _reason text default null)
returns void language sql security definer set search_path = public as $$
  insert into public.audit_events(actor_id, action, resource, reason) values (auth.uid(), _action, _resource, _reason)
$$;

-- onboarding RPCs
create or replace function public.complete_onboarding(_type public.account_type, _name text, _country text, _locale text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'unauthenticated'; end if;
  perform set_config('app.onboarding','on', true);
  update public.profiles set account_type = _type, display_name = _name, country = _country, locale = _locale, onboarded = true where id = auth.uid();
  insert into public.user_roles(user_id, role) values (auth.uid(), case when _type = 'guardian' then 'guardian'::public.app_role else 'student'::public.app_role end) on conflict do nothing;
  insert into public.notification_prefs(user_id) values (auth.uid()) on conflict do nothing;
  insert into public.consents(user_id, kind, version, granted) values (auth.uid(), 'terms', 'v1', true);
  perform public.audit('onboarding.completed', 'profile:'||auth.uid(), _type::text);
end $$;

create or replace function public.create_self_student(_name text, _country text, _locale text, _birth_year int, _level public.edu_level, _grade text)
returns uuid language plpgsql security definer set search_path = public as $$
declare age int := extract(year from now())::int - _birth_year; sid uuid;
begin
  if auth.uid() is null then raise exception 'unauthenticated'; end if;
  if not exists (select 1 from public.profiles where id = auth.uid() and account_type = 'adult') then raise exception 'adult account required'; end if;
  if age < public.adult_age() or age > 99 then raise exception 'age out of range for adult'; end if;
  if exists (select 1 from public.student_profiles where owner_user_id = auth.uid()) then raise exception 'student profile already exists'; end if;
  insert into public.student_profiles(owner_user_id, display_name, country, locale, birth_year, level, declared_grade, is_minor, created_by)
    values (auth.uid(), _name, _country, _locale, _birth_year, _level, _grade, false, auth.uid()) returning id into sid;
  perform public.audit('student.created', 'student:'||sid, 'adult self');
  return sid;
end $$;

create or replace function public.create_minor_student(_name text, _country text, _locale text, _birth_year int, _level public.edu_level, _grade text, _consent_version text)
returns uuid language plpgsql security definer set search_path = public as $$
declare age int := extract(year from now())::int - _birth_year; sid uuid;
begin
  if auth.uid() is null then raise exception 'unauthenticated'; end if;
  if not public.has_role(auth.uid(), 'guardian') then raise exception 'guardian role required'; end if;
  if age < 5 or age >= public.adult_age() then raise exception 'age out of range for minor'; end if;
  if coalesce(_consent_version,'') = '' then raise exception 'consent required'; end if;
  insert into public.student_profiles(owner_user_id, display_name, country, locale, birth_year, level, declared_grade, is_minor, created_by)
    values (null, _name, _country, _locale, _birth_year, _level, _grade, true, auth.uid()) returning id into sid;
  insert into public.guardian_relationships(student_id, guardian_id, consent_version) values (sid, auth.uid(), _consent_version);
  insert into public.consents(user_id, student_id, kind, version, granted) values (auth.uid(), sid, 'guardian_minor_registration', _consent_version, true);
  perform public.audit('student.created', 'student:'||sid, 'minor by guardian');
  return sid;
end $$;

create or replace function public.revoke_guardianship(_student uuid, _reason text)
returns void language plpgsql security definer set search_path = public as $$
begin
  update public.guardian_relationships set revoked_at = now()
    where student_id = _student and guardian_id = auth.uid() and revoked_at is null;
  if not found then raise exception 'no active relationship'; end if;
  insert into public.consents(user_id, student_id, kind, version, granted) values (auth.uid(), _student, 'guardian_minor_registration', 'revocation', false);
  perform public.audit('guardianship.revoked', 'student:'||_student, _reason);
end $$;

revoke execute on function public.complete_onboarding, public.create_self_student, public.create_minor_student, public.revoke_guardianship, public.audit from public, anon;
grant execute on function public.complete_onboarding, public.create_self_student, public.create_minor_student, public.revoke_guardianship, public.has_subject_entitlement to authenticated;
