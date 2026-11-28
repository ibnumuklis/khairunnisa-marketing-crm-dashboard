drop policy if exists "action_plans_insert_team_or_supervisor" on public.action_plans;
create policy "action_plans_insert_owner_or_supervisor" on public.action_plans
for insert to authenticated
with check (
  (owner_user_id = (select auth.uid()) and private.has_any_app_role(array['team','spv']::public.app_role[]))
  or private.has_any_app_role(array['management']::public.app_role[])
);
