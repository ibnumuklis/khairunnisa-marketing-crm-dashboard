ALTER TABLE public.user_roles ADD COLUMN branch_codes text[] NOT NULL DEFAULT '{}'::text[];
ALTER TABLE public.memberships ADD COLUMN branch_code text;
CREATE INDEX IF NOT EXISTS memberships_branch_code_idx ON public.memberships(branch_code);

CREATE OR REPLACE FUNCTION private.user_has_data_scope(p_owner_user_id uuid,p_branch_code text,p_related_branches text[])
RETURNS boolean LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_role public.app_role; v_branches text[];
BEGIN
  SELECT role,branch_codes INTO v_role,v_branches FROM public.user_roles WHERE user_id=auth.uid() AND is_active=true;
  IF v_role='management' THEN RETURN true; END IF;
  IF v_role='team' THEN RETURN p_owner_user_id=auth.uid(); END IF;
  IF v_role='spv' THEN
    RETURN (p_branch_code IS NOT NULL AND p_branch_code=ANY(COALESCE(v_branches,ARRAY[]::text[])))
      OR (COALESCE(p_related_branches,ARRAY[]::text[]) && COALESCE(v_branches,ARRAY[]::text[]));
  END IF;
  RETURN false;
END;
$$;
REVOKE ALL ON FUNCTION private.user_has_data_scope(uuid,text,text[]) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION private.user_has_data_scope(uuid,text,text[]) TO authenticated;

DROP POLICY IF EXISTS customers_read_owner_or_supervisor ON public.customers;
DROP POLICY IF EXISTS customers_insert_owner_or_supervisor ON public.customers;
DROP POLICY IF EXISTS customers_update_owner_or_supervisor ON public.customers;
CREATE POLICY customers_read_owner_or_supervisor ON public.customers FOR SELECT TO authenticated USING (private.user_has_data_scope(owner_user_id,NULL,related_branches));
CREATE POLICY customers_insert_owner_or_supervisor ON public.customers FOR INSERT TO authenticated WITH CHECK (private.user_has_data_scope(owner_user_id,NULL,related_branches));
CREATE POLICY customers_update_owner_or_supervisor ON public.customers FOR UPDATE TO authenticated USING (private.user_has_data_scope(owner_user_id,NULL,related_branches)) WITH CHECK (private.user_has_data_scope(owner_user_id,NULL,related_branches));

DROP POLICY IF EXISTS leads_read_assigned_or_supervisor ON public.leads;
DROP POLICY IF EXISTS leads_insert_owner_or_supervisor ON public.leads;
DROP POLICY IF EXISTS leads_update_owner_or_supervisor ON public.leads;
CREATE POLICY leads_read_assigned_or_supervisor ON public.leads FOR SELECT TO authenticated USING (private.user_has_data_scope(owner_user_id,branch_code,ARRAY[]::text[]));
CREATE POLICY leads_insert_owner_or_supervisor ON public.leads FOR INSERT TO authenticated WITH CHECK (private.user_has_data_scope(owner_user_id,branch_code,ARRAY[]::text[]));
CREATE POLICY leads_update_owner_or_supervisor ON public.leads FOR UPDATE TO authenticated USING (private.user_has_data_scope(owner_user_id,branch_code,ARRAY[]::text[])) WITH CHECK (private.user_has_data_scope(owner_user_id,branch_code,ARRAY[]::text[]));

DROP POLICY IF EXISTS transactions_read_supervisor ON public.transactions;
DROP POLICY IF EXISTS transactions_insert_supervisor ON public.transactions;
DROP POLICY IF EXISTS transactions_update_supervisor ON public.transactions;
CREATE POLICY transactions_read_supervisor ON public.transactions FOR SELECT TO authenticated USING (private.user_has_data_scope(NULL,branch_code,ARRAY[]::text[]));
CREATE POLICY transactions_insert_supervisor ON public.transactions FOR INSERT TO authenticated WITH CHECK (private.user_has_data_scope(NULL,branch_code,ARRAY[]::text[]));
CREATE POLICY transactions_update_supervisor ON public.transactions FOR UPDATE TO authenticated USING (private.user_has_data_scope(NULL,branch_code,ARRAY[]::text[])) WITH CHECK (private.user_has_data_scope(NULL,branch_code,ARRAY[]::text[]));

DROP POLICY IF EXISTS memberships_read_supervisor ON public.memberships;
DROP POLICY IF EXISTS memberships_insert_supervisor ON public.memberships;
DROP POLICY IF EXISTS memberships_update_supervisor ON public.memberships;
CREATE POLICY memberships_read_supervisor ON public.memberships FOR SELECT TO authenticated USING (private.user_has_data_scope(NULL,branch_code,ARRAY[]::text[]));
CREATE POLICY memberships_insert_supervisor ON public.memberships FOR INSERT TO authenticated WITH CHECK (private.user_has_data_scope(NULL,branch_code,ARRAY[]::text[]));
CREATE POLICY memberships_update_supervisor ON public.memberships FOR UPDATE TO authenticated USING (private.user_has_data_scope(NULL,branch_code,ARRAY[]::text[])) WITH CHECK (private.user_has_data_scope(NULL,branch_code,ARRAY[]::text[]));

DROP POLICY IF EXISTS marketing_costs_read_supervisor ON public.marketing_cost_records;
DROP POLICY IF EXISTS marketing_costs_insert_supervisor ON public.marketing_cost_records;
DROP POLICY IF EXISTS marketing_costs_update_supervisor ON public.marketing_cost_records;
CREATE POLICY marketing_costs_read_supervisor ON public.marketing_cost_records FOR SELECT TO authenticated USING (private.user_has_data_scope(NULL,branch_code,ARRAY[]::text[]));
CREATE POLICY marketing_costs_insert_supervisor ON public.marketing_cost_records FOR INSERT TO authenticated WITH CHECK (private.user_has_data_scope(NULL,branch_code,ARRAY[]::text[]));
CREATE POLICY marketing_costs_update_supervisor ON public.marketing_cost_records FOR UPDATE TO authenticated USING (private.user_has_data_scope(NULL,branch_code,ARRAY[]::text[])) WITH CHECK (private.user_has_data_scope(NULL,branch_code,ARRAY[]::text[]));

DROP POLICY IF EXISTS customer_interactions_read_assigned_or_supervisor ON public.customer_interactions;
DROP POLICY IF EXISTS customer_interactions_insert_owner_or_management ON public.customer_interactions;
DROP POLICY IF EXISTS customer_interactions_update_owner_or_supervisor ON public.customer_interactions;
CREATE POLICY customer_interactions_read_assigned_or_supervisor ON public.customer_interactions FOR SELECT TO authenticated USING (
 private.has_any_app_role(ARRAY['management']::public.app_role[])
 OR (owner_user_id=(SELECT auth.uid()) AND (
  (customer_id IS NOT NULL AND EXISTS (SELECT 1 FROM public.customers c WHERE c.id=customer_interactions.customer_id AND private.user_has_data_scope(c.owner_user_id,NULL,c.related_branches)))
  OR (lead_id IS NOT NULL AND EXISTS (SELECT 1 FROM public.leads l WHERE l.id=customer_interactions.lead_id AND private.user_has_data_scope(l.owner_user_id,l.branch_code,ARRAY[]::text[])))
 ))
);
CREATE POLICY customer_interactions_insert_owner_or_management ON public.customer_interactions FOR INSERT TO authenticated WITH CHECK (
 private.has_any_app_role(ARRAY['management']::public.app_role[])
 OR (owner_user_id=(SELECT auth.uid()) AND private.has_any_app_role(ARRAY['team','spv']::public.app_role[])
  AND (customer_id IS NULL OR EXISTS (SELECT 1 FROM public.customers c WHERE c.id=customer_interactions.customer_id AND private.user_has_data_scope(c.owner_user_id,NULL,c.related_branches)))
  AND (lead_id IS NULL OR EXISTS (SELECT 1 FROM public.leads l WHERE l.id=customer_interactions.lead_id AND private.user_has_data_scope(l.owner_user_id,l.branch_code,ARRAY[]::text[])))
 )
);
CREATE POLICY customer_interactions_update_owner_or_supervisor ON public.customer_interactions FOR UPDATE TO authenticated USING (
 private.has_any_app_role(ARRAY['management']::public.app_role[])
 OR (owner_user_id=(SELECT auth.uid())
  AND (customer_id IS NULL OR EXISTS (SELECT 1 FROM public.customers c WHERE c.id=customer_interactions.customer_id AND private.user_has_data_scope(c.owner_user_id,NULL,c.related_branches)))
  AND (lead_id IS NULL OR EXISTS (SELECT 1 FROM public.leads l WHERE l.id=customer_interactions.lead_id AND private.user_has_data_scope(l.owner_user_id,l.branch_code,ARRAY[]::text[])))
 )
) WITH CHECK (
 private.has_any_app_role(ARRAY['management']::public.app_role[])
 OR (owner_user_id=(SELECT auth.uid()) AND private.has_any_app_role(ARRAY['team','spv']::public.app_role[])
  AND (customer_id IS NULL OR EXISTS (SELECT 1 FROM public.customers c WHERE c.id=customer_interactions.customer_id AND private.user_has_data_scope(c.owner_user_id,NULL,c.related_branches)))
  AND (lead_id IS NULL OR EXISTS (SELECT 1 FROM public.leads l WHERE l.id=customer_interactions.lead_id AND private.user_has_data_scope(l.owner_user_id,l.branch_code,ARRAY[]::text[])))
 )
);