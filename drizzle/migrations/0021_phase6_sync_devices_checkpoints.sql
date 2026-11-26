create table public.sync_devices (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.student_profiles(id) on delete cascade,
  device_id text not null check (length(device_id) between 8 and 80),
  label text not null default 'Dispositivo' check (length(label) <= 60),
  registered_by uuid not null default auth.uid(),
  created_at timestamptz not null default now(),
  revoked_at timestamptz,
  revoked_by uuid,
  unique (student_id, device_id)
);
grant select on public.sync_devices to authenticated;
grant all on public.sync_devices to service_role;
alter table public.sync_devices enable row level security;
create policy "read own devices" on public.sync_devices for select to authenticated using (public.can_access_student(student_id, auth.uid()));

create table public.sync_checkpoints (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.student_profiles(id) on delete cascade,
  device_id text not null,
  scope text not null check (length(scope) <= 120),
  seq integer not null check (seq > 0),
  payload_hash text not null check (payload_hash ~ '^[0-9a-f]{64}$'),
  created_at timestamptz not null default now(),
  unique (student_id, device_id, scope, seq)
);
grant select on public.sync_checkpoints to authenticated;
grant all on public.sync_checkpoints to service_role;
alter table public.sync_checkpoints enable row level security;
create policy "read own checkpoints" on public.sync_checkpoints for select to authenticated using (public.can_access_student(student_id, auth.uid()));

create or replace function public.sync_register_device(_student uuid, _device text, _label text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or not public.can_access_student(_student, auth.uid()) then raise exception 'sin acceso'; end if;
  insert into public.sync_devices(student_id, device_id, label) values (_student, _device, left(coalesce(_label,'Dispositivo'),60))
  on conflict (student_id, device_id) do nothing;
end $$;

create or replace function public.sync_revoke_device(_student uuid, _device text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or not public.can_access_student(_student, auth.uid()) then raise exception 'sin acceso'; end if;
  update public.sync_devices set revoked_at = now(), revoked_by = auth.uid() where student_id = _student and device_id = _device and revoked_at is null;
end $$;

create or replace function public.sync_ack_checkpoint(_student uuid, _device text, _scope text, _seq integer, _hash text)
returns text language plpgsql security definer set search_path = public as $$
declare existing text;
begin
  if auth.uid() is null or not public.can_access_student(_student, auth.uid()) then raise exception 'sin acceso'; end if;
  if not exists (select 1 from public.sync_devices where student_id=_student and device_id=_device and revoked_at is null) then raise exception 'dispositivo revocado o no registrado'; end if;
  select payload_hash into existing from public.sync_checkpoints where student_id=_student and device_id=_device and scope=_scope and seq=_seq;
  if existing is not null then
    if existing <> _hash then raise exception 'conflicto de checkpoint'; end if;
    return existing;
  end if;
  insert into public.sync_checkpoints(student_id, device_id, scope, seq, payload_hash) values (_student,_device,_scope,_seq,_hash);
  return _hash;
end $$;
revoke all on function public.sync_register_device(uuid,text,text), public.sync_revoke_device(uuid,text), public.sync_ack_checkpoint(uuid,text,text,integer,text) from public, anon;
grant execute on function public.sync_register_device(uuid,text,text), public.sync_revoke_device(uuid,text), public.sync_ack_checkpoint(uuid,text,text,integer,text) to authenticated;