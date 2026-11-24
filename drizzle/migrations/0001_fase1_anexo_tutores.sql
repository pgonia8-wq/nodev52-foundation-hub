create unique index guardian_one_active_per_student on public.guardian_relationships (student_id) where revoked_at is null;
revoke execute on function public.revoke_guardianship(uuid, text) from authenticated;
comment on function public.revoke_guardianship(uuid, text) is 'DISABLED: revocation procedure pending owner decision (Anexo tutores §8.4)';