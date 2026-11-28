alter table public.user_roles add column if not exists display_name text;
drop policy if exists "user_roles_read_supervisor" on public.user_roles;
create policy "user_roles_read_supervisor" on public.user_roles
for select to authenticated
using (private.has_any_app_role(array['spv','management']::public.app_role[]));
