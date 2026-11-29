drop policy if exists "user_roles_read_self" on public.user_roles;
drop policy if exists "user_roles_read_supervisor" on public.user_roles;
create policy "user_roles_read_self_or_supervisor" on public.user_roles
for select to authenticated
using (
  user_id = (select auth.uid())
  or private.has_any_app_role(array['spv','management']::public.app_role[])
);

drop policy if exists "activities_insert_owner_or_supervisor" on public.activities;
create policy "activities_insert_owner_or_supervisor" on public.activities
for insert to authenticated
with check (
  (owner_user_id = (select auth.uid()) and private.has_any_app_role(array['team']::public.app_role[]))
  or private.has_any_app_role(array['spv','management']::public.app_role[])
);

drop policy if exists "leads_insert_owner_or_supervisor" on public.leads;
create policy "leads_insert_owner_or_supervisor" on public.leads
for insert to authenticated
with check (
  (owner_user_id = (select auth.uid()) and private.has_any_app_role(array['team']::public.app_role[]))
  or private.has_any_app_role(array['spv','management']::public.app_role[])
);

drop policy if exists "customers_insert_owner_or_supervisor" on public.customers;
create policy "customers_insert_owner_or_supervisor" on public.customers
for insert to authenticated
with check (
  (owner_user_id = (select auth.uid()) and private.has_any_app_role(array['team']::public.app_role[]))
  or private.has_any_app_role(array['spv','management']::public.app_role[])
);

drop policy if exists "action_plans_insert_owner_or_supervisor" on public.action_plans;
create policy "action_plans_insert_owner_or_supervisor" on public.action_plans
for insert to authenticated
with check (
  (owner_user_id = (select auth.uid()) and private.has_any_app_role(array['team']::public.app_role[]))
  or private.has_any_app_role(array['spv','management']::public.app_role[])
);
