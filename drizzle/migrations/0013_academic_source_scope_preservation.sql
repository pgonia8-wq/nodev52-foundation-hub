CREATE OR REPLACE FUNCTION public.academic_source_form(_fields jsonb) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE sid uuid:=nullif(_fields->>'id','')::uuid; scope text:=nullif(_fields->>'country',''); original_scope text; nid uuid; code text;
BEGIN
 PERFORM public.require_academic_editor();
 SELECT country INTO original_scope FROM public.content_sources WHERE id=sid;
 IF length(trim(coalesce(_fields->>'title','')))<2 OR length(trim(coalesce(_fields->>'license','')))<2 OR nullif(_fields->>'retrieved','') IS NULL THEN RAISE EXCEPTION 'Título, licencia y fecha requeridos'; END IF;
 IF nullif(_fields->>'url','') IS NOT NULL AND (_fields->>'url') !~ '^https?://' THEN RAISE EXCEPTION 'URL inválida'; END IF;
 IF scope IS NOT NULL AND scope NOT IN ('AR','CL','BR','CO','SV','MX') AND scope IS DISTINCT FROM original_scope THEN RAISE EXCEPTION 'País inválido'; END IF;
 code:=CASE scope WHEN 'Argentina' THEN 'AR' WHEN 'Chile' THEN 'CL' WHEN 'Brasil' THEN 'BR' WHEN 'Colombia' THEN 'CO' WHEN 'El Salvador' THEN 'SV' WHEN 'México' THEN 'MX' ELSE scope END;
 IF EXISTS(SELECT 1 FROM public.subject_source_references r WHERE r.source_id=sid AND r.country IS NOT NULL AND r.country IS DISTINCT FROM code) THEN RAISE EXCEPTION 'El país contradice referencias existentes'; END IF;
 IF sid IS NULL THEN
 INSERT INTO public.content_sources(title,url,publisher,license,country,retrieved_at,reviewed_at,is_official) VALUES(trim(_fields->>'title'),nullif(_fields->>'url',''),nullif(_fields->>'publisher',''),_fields->>'license',scope,(_fields->>'retrieved')::date,nullif(_fields->>'reviewed','')::date,false) RETURNING id INTO nid;
 ELSE
 UPDATE public.content_sources SET title=trim(_fields->>'title'),url=nullif(_fields->>'url',''),publisher=nullif(_fields->>'publisher',''),license=_fields->>'license',country=scope,retrieved_at=(_fields->>'retrieved')::date,reviewed_at=nullif(_fields->>'reviewed','')::date WHERE id=sid RETURNING id INTO nid;
 IF nid IS NULL THEN RAISE EXCEPTION 'Fuente no encontrada'; END IF;
 END IF;
 PERFORM public.audit('academic_source',nid::text,_fields::text);
 RETURN nid;
END $$;
REVOKE ALL ON FUNCTION public.academic_source_form(jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.academic_source_form(jsonb) TO authenticated;