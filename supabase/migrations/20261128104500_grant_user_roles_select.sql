-- The application reads the signed-in user's own role during dashboard authorization.
-- RLS policy user_roles_read_self_or_supervisor restricts visible rows to self or supervisors.
-- No INSERT, UPDATE, or DELETE privileges are granted to client roles.
grant select on table public.user_roles to authenticated;
