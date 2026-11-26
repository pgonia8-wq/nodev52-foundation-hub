CREATE TABLE public.ai_teacher_agents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (length(name) BETWEEN 2 AND 120),
  persona text NOT NULL DEFAULT '' CHECK (length(persona) <= 2000),
  instructions text NOT NULL DEFAULT '' CHECK (length(instructions) <= 8000),
  model text CHECK (model IN ('openai/gpt-6.1-sol','openai/gpt-6-astra')),
  enabled boolean NOT NULL DEFAULT true,
  updated_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.ai_teacher_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_id uuid NOT NULL REFERENCES public.ai_teacher_agents(id) ON DELETE CASCADE,
  subject_stable_key text,
  country text CHECK (country IN ('AR','BR','CL','CO','MX','SV')),
  level edu_level,
  priority integer NOT NULL DEFAULT 0,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE NULLS NOT DISTINCT (agent_id, subject_stable_key, country, level)
);
GRANT SELECT ON public.ai_teacher_agents, public.ai_teacher_assignments TO authenticated;
GRANT ALL ON public.ai_teacher_agents, public.ai_teacher_assignments TO service_role;
ALTER TABLE public.ai_teacher_agents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_teacher_assignments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "staff read agents" ON public.ai_teacher_agents FOR SELECT TO authenticated USING (public.admin_can('providers'));
CREATE POLICY "staff read assignments" ON public.ai_teacher_assignments FOR SELECT TO authenticated USING (public.admin_can('providers'));

CREATE OR REPLACE FUNCTION public.admin_teacher_save(_id uuid, _name text, _persona text, _instructions text, _model text, _enabled boolean, _reason text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r uuid;
BEGIN
  PERFORM admin_require('providers');
  IF length(coalesce(_reason,'')) < 5 THEN RAISE EXCEPTION 'Justificación requerida'; END IF;
  IF _id IS NULL THEN
    INSERT INTO ai_teacher_agents(name, persona, instructions, model, enabled, updated_by)
    VALUES (_name, coalesce(_persona,''), coalesce(_instructions,''), nullif(_model,''), _enabled, auth.uid()) RETURNING id INTO r;
  ELSE
    UPDATE ai_teacher_agents SET name=_name, persona=coalesce(_persona,''), instructions=coalesce(_instructions,''), model=nullif(_model,''), enabled=_enabled, updated_by=auth.uid(), updated_at=now() WHERE id=_id RETURNING id INTO r;
    IF r IS NULL THEN RAISE EXCEPTION 'Profesor no encontrado'; END IF;
  END IF;
  INSERT INTO admin_audit(actor_id, action, resource, reason) VALUES (auth.uid(), 'teacher_save', r::text, _reason);
  RETURN r;
END $$;

CREATE OR REPLACE FUNCTION public.admin_teacher_assign(_agent uuid, _subject text, _country text, _level edu_level, _priority integer, _reason text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r uuid;
BEGIN
  PERFORM admin_require('providers');
  IF length(coalesce(_reason,'')) < 5 THEN RAISE EXCEPTION 'Justificación requerida'; END IF;
  IF nullif(_subject,'') IS NOT NULL AND NOT EXISTS (SELECT 1 FROM subjects WHERE stable_key=_subject) THEN RAISE EXCEPTION 'Materia inexistente'; END IF;
  INSERT INTO ai_teacher_assignments(agent_id, subject_stable_key, country, level, priority, created_by)
  VALUES (_agent, nullif(_subject,''), nullif(_country,''), _level, coalesce(_priority,0), auth.uid()) RETURNING id INTO r;
  INSERT INTO admin_audit(actor_id, action, resource, reason) VALUES (auth.uid(), 'teacher_assign', r::text, _reason);
  RETURN r;
END $$;

CREATE OR REPLACE FUNCTION public.admin_teacher_unassign(_id uuid, _reason text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM admin_require('providers');
  IF length(coalesce(_reason,'')) < 5 THEN RAISE EXCEPTION 'Justificación requerida'; END IF;
  DELETE FROM ai_teacher_assignments WHERE id=_id;
  INSERT INTO admin_audit(actor_id, action, resource, reason) VALUES (auth.uid(), 'teacher_unassign', _id::text, _reason);
END $$;

REVOKE ALL ON FUNCTION public.admin_teacher_save(uuid,text,text,text,text,boolean,text), public.admin_teacher_assign(uuid,text,text,edu_level,integer,text), public.admin_teacher_unassign(uuid,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_teacher_save(uuid,text,text,text,text,boolean,text), public.admin_teacher_assign(uuid,text,text,edu_level,integer,text), public.admin_teacher_unassign(uuid,text) TO authenticated;