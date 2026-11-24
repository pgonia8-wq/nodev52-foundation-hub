do $$
declare p uuid; s1 uuid; s2 uuid; src uuid; r text := '';
begin
  select id into p from public.programs where stable_key='car-medicina';
  update public.programs set status='in_review' where id=p; update public.programs set status='approved' where id=p;
  begin update public.programs set status='published' where id=p; r:=r||'FAIL publish-sin-mapa; '; exception when others then r:=r||'OK bloquea carrera sin mapa; '; end;
  begin update public.programs set status='draft' where id=p; r:=r||'FAIL salto; '; exception when others then r:=r||'OK bloquea transición inválida; '; end;
  insert into public.subjects(stable_key,level,name) values ('t-a','universidad','A') returning id into s1;
  insert into public.subjects(stable_key,level,name) values ('t-b','universidad','B') returning id into s2;
  insert into public.subject_prerequisites values (s2,s1);
  begin insert into public.subject_prerequisites values (s1,s2); r:=r||'FAIL ciclo; '; exception when others then r:=r||'OK bloquea ciclo; '; end;
  begin insert into public.subjects(stable_key,level,name) values ('t-a','universidad','A dup'); r:=r||'FAIL dup; '; exception when others then r:=r||'OK no duplica; '; end;
  update public.subjects set status='in_review' where id=s1; update public.subjects set status='approved' where id=s1;
  begin update public.subjects set status='published' where id=s1; r:=r||'FAIL sin fuente; '; exception when others then r:=r||'OK exige fuente; '; end;
  insert into public.content_sources(title,license,retrieved_at) values ('x','CC-BY',current_date) returning id into src;
  update public.subjects set source_id=src where id=s1;
  begin update public.subjects set status='published' where id=s1; r:=r||'FAIL sin competencias; '; exception when others then r:=r||'OK exige competencias; '; end;
  insert into public.competencies(subject_id,stable_key,description) values (s1,'c1','d');
  update public.subjects set status='published' where id=s1;
  begin update public.subjects set name='cambio' where id=s1; r:=r||'FAIL inmutable; '; exception when others then r:=r||'OK publicada inmutable; '; end;
  insert into public.subjects(stable_key,version,level,name) values ('t-a',2,'universidad','A v2');
  update public.subjects set status='retired' where id=s1; r:=r||'OK versión 2 + retiro (rollback) ';
  raise exception 'RESULT: %', r;
end $$;
