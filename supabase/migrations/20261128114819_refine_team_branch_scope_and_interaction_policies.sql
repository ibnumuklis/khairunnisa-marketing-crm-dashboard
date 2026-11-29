CREATE OR REPLACE FUNCTION private.user_has_data_scope(p_owner_user_id uuid,p_branch_code text,p_related_branches text[])
RETURNS boolean LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_role public.app_role; v_branches text[];
BEGIN
  SELECT role,branch_codes INTO v_role,v_branches FROM public.user_roles WHERE user_id=auth.uid() AND is_active=true;
  v_branches := COALESCE(v_branches,ARRAY[]::text[]);
  IF v_role='management' THEN RETURN true; END IF;
  IF v_role='team' THEN
    IF cardinality(v_branches)=0 OR p_owner_user_id<>auth.uid() THEN RETURN false; END IF;
    RETURN (p_branch_code IS NOT NULL AND p_branch_code=ANY(v_branches))
      OR (COALESCE(p_related_branches,ARRAY[]::text[]) && v_branches);
  END IF;
  IF v_role='spv' THEN
    RETURN (p_branch_code IS NOT NULL AND p_branch_code=ANY(v_branches))
      OR (COALESCE(p_related_branches,ARRAY[]::text[]) && v_branches);
  END IF;
  RETURN false;
END;
$$;

DROP POLICY IF EXISTS customer_interactions_read_assigned_or_supervisor ON public.customer_interactions;
DROP POLICY IF EXISTS customer_interactions_update_owner_or_supervisor ON public.customer_interactions;
CREATE POLICY customer_interactions_read_assigned_or_supervisor ON public.customer_interactions FOR SELECT TO authenticated USING (
 private.has_any_app_role(ARRAY['management']::public.app_role[])
 OR (owner_user_id=(SELECT auth.uid())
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