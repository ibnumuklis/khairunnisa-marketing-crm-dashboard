-- The privileged admin-users Edge Function appends role-management audit entries only.
GRANT INSERT ON TABLE public.audit_logs TO service_role;