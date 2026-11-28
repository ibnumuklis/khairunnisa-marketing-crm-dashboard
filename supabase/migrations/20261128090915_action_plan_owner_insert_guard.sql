DROP POLICY IF EXISTS "action_plans_insert_team_or_supervisor" ON public.action_plans;
CREATE POLICY "action_plans_insert_owner_or_supervisor" ON public.action_plans
FOR INSERT TO authenticated
WITH CHECK (
  (owner_user_id = (SELECT auth.uid()) AND private.has_any_app_role(ARRAY['team']::public.app_role[]))
  OR private.has_any_app_role(ARRAY['spv','management']::public.app_role[])
);