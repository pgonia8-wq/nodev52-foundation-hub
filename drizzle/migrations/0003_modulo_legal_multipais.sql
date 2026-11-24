create table public.legal_documents (
  id uuid primary key default gen_random_uuid(),
  country text not null check (country in ('AR','CL','BR','CO','SV','MX')),
  kind text not null check (kind in ('terms','privacy_policy','privacy_notice_short','privacy_notice_full','guardian_notice','minor_privacy','specific_consent','ai_notice','media_processing_notice','cookies','subscriptions_refunds','security_acceptable_use','retention_deletion','international_transfers','rights_channel')),
  acceptance_type text not null check (acceptance_type in ('contract','data_consent','optional_authorization','feature_permission','information_only')),
  audience text not null default 'all' check (audience in ('all','adult','guardian','minor')),
  required boolean not null default true,
  locale text not null check (locale in ('es','pt-BR')),
  version text not null,
  status text not null default 'draft' check (status in ('draft','pending_legal_review','approved','retired')),
  effective_from date,
  body text,
  created_at timestamptz not null default now(),
  unique (country, kind, locale, version)
);
grant select on public.legal_documents to authenticated;
grant all on public.legal_documents to service_role;
alter table public.legal_documents enable row level security;
create policy "approved legal docs readable" on public.legal_documents for select to authenticated using (status = 'approved');

create table public.legal_acceptances (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  student_id uuid references public.student_profiles(id),
  holder text not null check (holder in ('self','guardian_for_minor')),
  document_id uuid not null references public.legal_documents(id),
  country text not null,
  purpose text not null,
  accepted boolean not null,
  created_at timestamptz not null default now()
);
grant select on public.legal_acceptances to authenticated;
grant all on public.legal_acceptances to service_role;
alter table public.legal_acceptances enable row level security;
create policy "own acceptances readable" on public.legal_acceptances for select to authenticated using (user_id = auth.uid());

create or replace function public.record_legal_decision(_document uuid, _accepted boolean, _student uuid default null)
returns void language plpgsql security definer set search_path = public as $$
declare d public.legal_documents;
begin
  if auth.uid() is null then raise exception 'unauthenticated'; end if;
  select * into d from public.legal_documents where id = _document;
  if d.id is null or d.status <> 'approved' then raise exception 'document not approved'; end if;
  if d.effective_from is not null and d.effective_from > current_date then raise exception 'document not yet effective'; end if;
  if _student is not null and not public.is_active_guardian(_student, auth.uid()) then raise exception 'not guardian of student'; end if;
  if not _accepted and d.acceptance_type = 'information_only' then raise exception 'nothing to revoke'; end if;
  insert into public.legal_acceptances(user_id, student_id, holder, document_id, country, purpose, accepted)
    values (auth.uid(), _student, case when _student is null then 'self' else 'guardian_for_minor' end, d.id, d.country, d.kind||':'||d.acceptance_type, _accepted);
  perform public.audit(case when _accepted then 'legal.accepted' else 'legal.revoked' end, 'legal_document:'||d.id, d.country||' '||d.kind||' '||d.version);
end $$;

create or replace function public.legal_readiness(_country text)
returns table(kind text, locale text, missing boolean) language sql stable security definer set search_path = public as $$
  select r.kind, r.locale, not exists (select 1 from public.legal_documents d where d.country = _country and d.kind = r.kind and d.locale = r.locale and d.status = 'approved' and (d.effective_from is null or d.effective_from <= current_date))
  from (select distinct kind, locale from public.legal_documents where country = _country and required) r
$$;

revoke execute on function public.record_legal_decision(uuid, boolean, uuid), public.legal_readiness(text) from public, anon;
grant execute on function public.record_legal_decision(uuid, boolean, uuid), public.legal_readiness(text) to authenticated;