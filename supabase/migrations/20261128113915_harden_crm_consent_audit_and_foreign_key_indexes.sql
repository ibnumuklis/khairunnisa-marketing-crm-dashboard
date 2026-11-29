-- Foreign-key indexes for joins, owner assignment and import traceability.
CREATE INDEX IF NOT EXISTS baseline_metrics_created_by_idx ON public.baseline_metrics(created_by);
CREATE INDEX IF NOT EXISTS baseline_metrics_import_batch_idx ON public.baseline_metrics(import_batch_id);
CREATE INDEX IF NOT EXISTS campaigns_import_batch_idx ON public.campaigns(import_batch_id);
CREATE INDEX IF NOT EXISTS content_metrics_import_batch_idx ON public.content_metrics(import_batch_id);
CREATE INDEX IF NOT EXISTS customer_interactions_created_by_idx ON public.customer_interactions(created_by);
CREATE INDEX IF NOT EXISTS customer_interactions_import_batch_idx ON public.customer_interactions(import_batch_id);
CREATE INDEX IF NOT EXISTS customer_interactions_lead_idx ON public.customer_interactions(lead_id);
CREATE INDEX IF NOT EXISTS customers_import_batch_idx ON public.customers(import_batch_id);
CREATE INDEX IF NOT EXISTS import_batches_created_by_idx ON public.import_batches(created_by);
CREATE INDEX IF NOT EXISTS integration_connections_updated_by_idx ON public.integration_connections(updated_by);
CREATE INDEX IF NOT EXISTS integration_sync_logs_initiated_by_idx ON public.integration_sync_logs(initiated_by);
CREATE INDEX IF NOT EXISTS leads_import_batch_idx ON public.leads(import_batch_id);
CREATE INDEX IF NOT EXISTS marketing_costs_campaign_idx ON public.marketing_cost_records(campaign_id);
CREATE INDEX IF NOT EXISTS marketing_costs_created_by_idx ON public.marketing_cost_records(created_by);
CREATE INDEX IF NOT EXISTS marketing_costs_import_batch_idx ON public.marketing_cost_records(import_batch_id);
CREATE INDEX IF NOT EXISTS memberships_import_batch_idx ON public.memberships(import_batch_id);
CREATE INDEX IF NOT EXISTS promotions_created_by_idx ON public.promotions(created_by);
CREATE INDEX IF NOT EXISTS promotions_import_batch_idx ON public.promotions(import_batch_id);
CREATE INDEX IF NOT EXISTS transactions_import_batch_idx ON public.transactions(import_batch_id);

-- Consent opt-in must include evidence metadata.
CREATE OR REPLACE FUNCTION private.enforce_consent_evidence()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF NEW.consent_status = 'opted_in'
     AND (NEW.consent_captured_at IS NULL OR NULLIF(btrim(NEW.consent_source), '') IS NULL) THEN
    RAISE EXCEPTION 'Consent opt-in requires a capture timestamp and evidence source.';
  END IF;
  IF NEW.consent_status IN ('opted_out','revoked') THEN
    NEW.communication_opt_out := true;
  ELSIF NEW.consent_status = 'opted_in' THEN
    NEW.communication_opt_out := false;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION private.enforce_consent_evidence() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER customers_enforce_consent_evidence
BEFORE INSERT OR UPDATE OF consent_status, consent_captured_at, consent_source, communication_opt_out
ON public.customers FOR EACH ROW EXECUTE FUNCTION private.enforce_consent_evidence();
CREATE TRIGGER leads_enforce_consent_evidence
BEFORE INSERT OR UPDATE OF consent_status, consent_captured_at, consent_source, communication_opt_out
ON public.leads FOR EACH ROW EXECUTE FUNCTION private.enforce_consent_evidence();

-- Consent is enforced in PostgreSQL so direct REST calls cannot bypass the UI.
CREATE OR REPLACE FUNCTION private.enforce_customer_interaction_consent()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_status text; v_opt_out boolean;
BEGIN
  IF NEW.direction = 'outbound' AND NEW.channel IN ('whatsapp','email','instagram','facebook') THEN
    IF NEW.customer_id IS NOT NULL THEN
      SELECT consent_status, communication_opt_out INTO v_status, v_opt_out
      FROM public.customers WHERE id = NEW.customer_id;
      IF NOT FOUND OR v_status <> 'opted_in' OR v_opt_out THEN
        RAISE EXCEPTION 'Outbound marketing interaction blocked: customer consent is not opted-in.';
      END IF;
    END IF;
    IF NEW.lead_id IS NOT NULL THEN
      SELECT consent_status, communication_opt_out INTO v_status, v_opt_out
      FROM public.leads WHERE id = NEW.lead_id;
      IF NOT FOUND OR v_status <> 'opted_in' OR v_opt_out THEN
        RAISE EXCEPTION 'Outbound marketing interaction blocked: lead consent is not opted-in.';
      END IF;
    END IF;
    NEW.consent_checked := true;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION private.enforce_customer_interaction_consent() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER customer_interactions_enforce_consent
BEFORE INSERT OR UPDATE OF customer_id, lead_id, channel, direction
ON public.customer_interactions FOR EACH ROW EXECUTE FUNCTION private.enforce_customer_interaction_consent();

-- Team members can only interact with contacts assigned to them.
DROP POLICY IF EXISTS customer_interactions_read_assigned_or_supervisor ON public.customer_interactions;
DROP POLICY IF EXISTS customer_interactions_insert_owner_or_management ON public.customer_interactions;
DROP POLICY IF EXISTS customer_interactions_update_owner_or_supervisor ON public.customer_interactions;

CREATE POLICY customer_interactions_read_assigned_or_supervisor
ON public.customer_interactions FOR SELECT TO authenticated
USING (
  private.has_any_app_role(ARRAY['spv','management']::public.app_role[])
  OR (
    owner_user_id = (SELECT auth.uid())
    AND (customer_id IS NULL OR EXISTS (
      SELECT 1 FROM public.customers c WHERE c.id = customer_interactions.customer_id AND c.owner_user_id = (SELECT auth.uid())
    ))
    AND (lead_id IS NULL OR EXISTS (
      SELECT 1 FROM public.leads l WHERE l.id = customer_interactions.lead_id AND l.owner_user_id = (SELECT auth.uid())
    ))
  )
);
CREATE POLICY customer_interactions_insert_owner_or_management
ON public.customer_interactions FOR INSERT TO authenticated
WITH CHECK (
  private.has_any_app_role(ARRAY['management']::public.app_role[])
  OR (
    owner_user_id = (SELECT auth.uid())
    AND private.has_any_app_role(ARRAY['team','spv']::public.app_role[])
    AND (customer_id IS NULL OR EXISTS (
      SELECT 1 FROM public.customers c WHERE c.id = customer_interactions.customer_id AND c.owner_user_id = (SELECT auth.uid())
    ))
    AND (lead_id IS NULL OR EXISTS (
      SELECT 1 FROM public.leads l WHERE l.id = customer_interactions.lead_id AND l.owner_user_id = (SELECT auth.uid())
    ))
  )
);
CREATE POLICY customer_interactions_update_owner_or_supervisor
ON public.customer_interactions FOR UPDATE TO authenticated
USING (
  private.has_any_app_role(ARRAY['spv','management']::public.app_role[])
  OR (
    owner_user_id = (SELECT auth.uid())
    AND (customer_id IS NULL OR EXISTS (
      SELECT 1 FROM public.customers c WHERE c.id = customer_interactions.customer_id AND c.owner_user_id = (SELECT auth.uid())
    ))
    AND (lead_id IS NULL OR EXISTS (
      SELECT 1 FROM public.leads l WHERE l.id = customer_interactions.lead_id AND l.owner_user_id = (SELECT auth.uid())
    ))
  )
)
WITH CHECK (
  private.has_any_app_role(ARRAY['spv','management']::public.app_role[])
  OR (
    owner_user_id = (SELECT auth.uid())
    AND (customer_id IS NULL OR EXISTS (
      SELECT 1 FROM public.customers c WHERE c.id = customer_interactions.customer_id AND c.owner_user_id = (SELECT auth.uid())
    ))
    AND (lead_id IS NULL OR EXISTS (
      SELECT 1 FROM public.leads l WHERE l.id = customer_interactions.lead_id AND l.owner_user_id = (SELECT auth.uid())
    ))
  )
);

-- Append-only audit records contain operational metadata, not direct contact identifiers or message content.
CREATE OR REPLACE FUNCTION private.audit_sensitive_changes()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_old jsonb := NULL; v_new jsonb := NULL; v_record_id text;
BEGIN
  IF TG_OP = 'INSERT' THEN
    v_new := to_jsonb(NEW);
  ELSIF TG_OP = 'UPDATE' THEN
    v_old := to_jsonb(OLD);
    v_new := to_jsonb(NEW);
  END IF;
  IF v_new ? 'import_batch_id' AND NULLIF(v_new->>'import_batch_id','') IS NOT NULL THEN
    RETURN NEW;
  END IF;
  v_old := v_old - ARRAY['phone','phone_raw','phone_normalized','email','full_name','lead_name','caption','notes','product_notes','name_variants','consent_source','summary','outcome','follow_up_h1','follow_up_h2','follow_up_h3']::text[];
  v_new := v_new - ARRAY['phone','phone_raw','phone_normalized','email','full_name','lead_name','caption','notes','product_notes','name_variants','consent_source','summary','outcome','follow_up_h1','follow_up_h2','follow_up_h3']::text[];
  v_record_id := COALESCE(v_new->>'id', v_new->>'customer_code', v_new->>'lead_code', v_new->>'campaign_code');
  INSERT INTO public.audit_logs (actor_user_id, action, table_name, record_id, old_data, new_data)
  VALUES (auth.uid(), lower(TG_OP), TG_TABLE_NAME, v_record_id, v_old, v_new);
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION private.audit_sensitive_changes() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER audit_customers_changes AFTER INSERT OR UPDATE ON public.customers FOR EACH ROW EXECUTE FUNCTION private.audit_sensitive_changes();
CREATE TRIGGER audit_leads_changes AFTER INSERT OR UPDATE ON public.leads FOR EACH ROW EXECUTE FUNCTION private.audit_sensitive_changes();
CREATE TRIGGER audit_transactions_changes AFTER INSERT OR UPDATE ON public.transactions FOR EACH ROW EXECUTE FUNCTION private.audit_sensitive_changes();
CREATE TRIGGER audit_campaigns_changes AFTER INSERT OR UPDATE ON public.campaigns FOR EACH ROW EXECUTE FUNCTION private.audit_sensitive_changes();
CREATE TRIGGER audit_promotions_changes AFTER INSERT OR UPDATE ON public.promotions FOR EACH ROW EXECUTE FUNCTION private.audit_sensitive_changes();
CREATE TRIGGER audit_marketing_costs_changes AFTER INSERT OR UPDATE ON public.marketing_cost_records FOR EACH ROW EXECUTE FUNCTION private.audit_sensitive_changes();
CREATE TRIGGER audit_customer_interactions_changes AFTER INSERT OR UPDATE ON public.customer_interactions FOR EACH ROW EXECUTE FUNCTION private.audit_sensitive_changes();
CREATE TRIGGER audit_memberships_changes AFTER INSERT OR UPDATE ON public.memberships FOR EACH ROW EXECUTE FUNCTION private.audit_sensitive_changes();
CREATE TRIGGER audit_budgets_changes AFTER INSERT OR UPDATE ON public.budgets FOR EACH ROW EXECUTE FUNCTION private.audit_sensitive_changes();
CREATE TRIGGER audit_expense_transactions_changes AFTER INSERT OR UPDATE ON public.expense_transactions FOR EACH ROW EXECUTE FUNCTION private.audit_sensitive_changes();

REVOKE TRUNCATE, TRIGGER, REFERENCES ON ALL TABLES IN SCHEMA public FROM service_role;
