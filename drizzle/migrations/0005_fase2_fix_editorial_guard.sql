create or replace function public.editorial_guard() returns trigger language plpgsql security definer set search_path = public as $$
declare ok boolean; j_new jsonb := to_jsonb(new); j_old jsonb := to_jsonb(old);
begin
  if new.status is distinct from old.status then
    ok := (old.status, new.status) in (('draft','in_review'),('in_review','draft'),('in_review','approved'),('approved','published'),('published','retired'),('approved','retired'),('draft','retired'));
    if not ok then raise exception 'invalid editorial transition % -> %', old.status, new.status; end if;
    if new.status = 'published' then
      if tg_table_name = 'programs' and not ((j_new->>'map_complete')::boolean and (j_new->>'map_reviewed')::boolean) then
        raise exception 'program cannot be published without a complete reviewed map';
      end if;
      if tg_table_name = 'subjects' then
        if j_new->>'source_id' is null then raise exception 'subject cannot be published without a traceable source'; end if;
        if not exists (select 1 from public.competencies c where c.subject_id = new.id) then raise exception 'subject cannot be published without competencies'; end if;
      end if;
    end if;
    insert into public.editorial_events(entity, entity_id, from_status, to_status, actor_id) values (tg_table_name, new.id, old.status, new.status, auth.uid());
  end if;
  if tg_table_name = 'subjects' and old.status = 'published'
     and (j_new - 'status') is distinct from (j_old - 'status') then
    raise exception 'published subject is immutable; create a new version';
  end if;
  return new;
end $$;