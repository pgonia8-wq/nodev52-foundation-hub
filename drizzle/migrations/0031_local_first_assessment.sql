BEGIN;
ALTER TABLE public.assessments ADD COLUMN lf_hash text CHECK(lf_hash ~ '^[a-f0-9]{64}$'), ADD COLUMN lf_seq bigint;
CREATE UNIQUE INDEX assessment_lf_seq ON public.assessments(student_id,subject_stable_key,lf_seq) WHERE lf_seq IS NOT NULL;
GRANT SELECT(lf_seq,lf_hash) ON public.assessments TO authenticated;
ALTER TABLE public.assessments ADD CONSTRAINT lf_no_new_result CHECK(result IS NULL AND grader_agreement IS NULL) NOT VALID;
REVOKE INSERT, UPDATE ON public.assessment_evidence FROM service_role;
CREATE FUNCTION public.lf_assessment_ack(p_id uuid,p_parent text,p_hash text) RETURNS void LANGUAGE plpgsql SET search_path = '' AS $$
DECLARE a public.assessments; h text; n bigint;
BEGIN
 IF p_hash IS NULL OR p_hash !~ '^[a-f0-9]{64}$' THEN RAISE EXCEPTION 'hash_invalido'; END IF;
 SELECT * INTO STRICT a FROM public.assessments WHERE id=p_id FOR UPDATE;
 IF a.status='scored' AND a.lf_hash=p_hash THEN RETURN; END IF;
 IF a.status<>'open' THEN RAISE EXCEPTION 'evaluacion_cerrada'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(a.student_id::text||':'||a.subject_stable_key,0));
 SELECT lf_hash,lf_seq INTO h,n FROM public.assessments WHERE student_id=a.student_id AND subject_stable_key=a.subject_stable_key AND lf_seq IS NOT NULL ORDER BY lf_seq DESC LIMIT 1;
 IF h IS DISTINCT FROM p_parent THEN RAISE EXCEPTION 'historial_cambio'; END IF;
 UPDATE public.assessments SET status='scored',scored_at=clock_timestamp(),lf_hash=p_hash,lf_seq=coalesce(n,0)+1,hints='{}' WHERE id=p_id;
END $$;
REVOKE ALL ON FUNCTION public.lf_assessment_ack(uuid,text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.lf_assessment_ack(uuid,text,text) TO service_role;
COMMIT;
