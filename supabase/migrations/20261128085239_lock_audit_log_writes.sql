-- Audit records must be written by trusted server-side processes only.
drop policy if exists "audit_logs_insert_authenticated" on public.audit_logs;
revoke insert on public.audit_logs from authenticated, anon;
