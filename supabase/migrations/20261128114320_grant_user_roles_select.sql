-- The application reads the signed-in user's own role during dashboard authorization.
-- RLS policy user_roles_read_self_or_supervisor restricts visible rows to self or supervisors.
-- No INSERT, UPDATE, or DELETE privileges are granted to client roles.
GRANT SELECT ON TABLE public.user_roles TO authenticated;