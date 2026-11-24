drop index if exists public.guardian_one_active_per_student;

create or replace function public.enforce_max_guardians() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.revoked_at is null and (select count(*) from public.guardian_relationships g
      where g.student_id = new.student_id and g.revoked_at is null and g.id <> new.id) >= 2 then
    raise exception 'max 2 active guardians per student';
  end if;
  return new;
end $$;
create trigger guardian_max_two before insert or update on public.guardian_relationships for each row execute function public.enforce_max_guardians();

grant execute on function public.revoke_guardianship(uuid, text) to authenticated;
comment on function public.revoke_guardianship(uuid, text) is 'Guardian revokes own relationship (owner re-enabled)';

alter table public.student_profiles add column birth_date date;
update public.student_profiles set birth_date = make_date(birth_year, 1, 1) where birth_date is null;

create or replace function public.age_from_date(_d date) returns int language sql stable as $$
  select extract(year from age(current_date, _d))::int
$$;

create or replace function public.create_self_student(_name text, _country text, _locale text, _birth_date date, _level public.edu_level, _grade text)
returns uuid language plpgsql security definer set search_path = public as $$
declare a int := public.age_from_date(_birth_date); sid uuid;
begin
  if auth.uid() is null then raise exception 'unauthenticated'; end if;
  if not exists (select 1 from public.profiles where id = auth.uid() and account_type = 'adult') then raise exception 'adult account required'; end if;
  if a < public.adult_age() or a > 99 then raise exception 'age out of range for adult'; end if;
  if exists (select 1 from public.student_profiles where owner_user_id = auth.uid()) then raise exception 'student profile already exists'; end if;
  insert into public.student_profiles(owner_user_id, display_name, country, locale, birth_year, birth_date, level, declared_grade, is_minor, created_by)
    values (auth.uid(), _name, _country, _locale, extract(year from _birth_date)::int, _birth_date, _level, _grade, false, auth.uid()) returning id into sid;
  perform public.audit('student.created', 'student:'||sid, 'adult self');
  return sid;
end $$;

create or replace function public.create_minor_student(_name text, _country text, _locale text, _birth_date date, _level public.edu_level, _grade text, _consent_version text)
returns uuid language plpgsql security definer set search_path = public as $$
declare a int := public.age_from_date(_birth_date); sid uuid;
begin
  if auth.uid() is null then raise exception 'unauthenticated'; end if;
  if not public.has_role(auth.uid(), 'guardian') then raise exception 'guardian role required'; end if;
  if a < 5 or a >= public.adult_age() then raise exception 'age out of range for minor'; end if;
  if coalesce(_consent_version,'') = '' then raise exception 'consent required'; end if;
  insert into public.student_profiles(owner_user_id, display_name, country, locale, birth_year, birth_date, level, declared_grade, is_minor, created_by)
    values (null, _name, _country, _locale, extract(year from _birth_date)::int, _birth_date, _level, _grade, true, auth.uid()) returning id into sid;
  insert into public.guardian_relationships(student_id, guardian_id, consent_version) values (sid, auth.uid(), _consent_version);
  insert into public.consents(user_id, student_id, kind, version, granted) values (auth.uid(), sid, 'guardian_minor_registration', _consent_version, true);
  perform public.audit('student.created', 'student:'||sid, 'minor by guardian');
  return sid;
end $$;

create or replace function public.add_co_guardian(_student uuid, _email text, _consent_version text)
returns void language plpgsql security definer set search_path = public as $$
declare gid uuid;
begin
  if not public.is_active_guardian(_student, auth.uid()) then raise exception 'not an active guardian of this student'; end if;
  select u.id into gid from auth.users u join public.profiles p on p.id = u.id
    where lower(u.email) = lower(trim(_email)) and p.account_type = 'guardian';
  if gid is null then raise exception 'no guardian account with that email'; end if;
  if exists (select 1 from public.guardian_relationships where student_id = _student and guardian_id = gid and revoked_at is null) then raise exception 'already a guardian'; end if;
  insert into public.guardian_relationships(student_id, guardian_id, consent_version) values (_student, gid, _consent_version)
    on conflict (student_id, guardian_id) do update set revoked_at = null, consent_version = excluded.consent_version, consent_at = now();
  insert into public.consents(user_id, student_id, kind, version, granted) values (auth.uid(), _student, 'co_guardian_added', _consent_version, true);
  perform public.audit('guardianship.co_added', 'student:'||_student, gid::text);
end $$;

create or replace function public.sync_majority() returns int language plpgsql security definer set search_path = public as $$
declare n int;
begin
  with up as (update public.student_profiles set is_minor = false
    where is_minor and birth_date is not null and public.age_from_date(birth_date) >= public.adult_age() returning id)
  select count(*) into n from up;
  if n > 0 then insert into public.audit_events(action, resource, reason) values ('student.reached_majority', 'batch', n::text); end if;
  return n;
end $$;

revoke execute on function public.create_self_student(text,text,text,date,public.edu_level,text), public.create_minor_student(text,text,text,date,public.edu_level,text,text), public.add_co_guardian(uuid,text,text), public.sync_majority() from public, anon;
grant execute on function public.create_self_student(text,text,text,date,public.edu_level,text), public.create_minor_student(text,text,text,date,public.edu_level,text,text), public.add_co_guardian(uuid,text,text) to authenticated;
revoke execute on function public.create_self_student(text,text,text,int,public.edu_level,text), public.create_minor_student(text,text,text,int,public.edu_level,text,text) from authenticated;

create extension if not exists pg_cron;
select cron.schedule('nodev52-sync-majority', '15 6 * * *', 'select public.sync_majority()');