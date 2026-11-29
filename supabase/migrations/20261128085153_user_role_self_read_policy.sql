grant select on public.user_roles to authenticated;
create policy "user_roles_read_self" on public.user_roles
for select to authenticated
using (user_id = (select auth.uid()));
