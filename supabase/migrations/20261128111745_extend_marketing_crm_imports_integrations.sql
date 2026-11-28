-- Extend the internal Marketing & CRM schema for source-aware imports,
-- CRM interactions, campaign promotions, cost reconciliation, and integrations.
-- All new public tables have RLS and explicit grants.

CREATE TABLE public.import_batches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_file text NOT NULL,
  source_type text NOT NULL CHECK (source_type IN ('order_history','lead_history','content_metrics','campaigns','promotions','marketing_costs','membership','baseline_metrics','manual')),
  source_period_start date,
  source_period_end date,
  file_checksum text,
  total_rows integer NOT NULL DEFAULT 0 CHECK (total_rows >= 0),
  imported_rows integer NOT NULL DEFAULT 0 CHECK (imported_rows >= 0),
  skipped_rows integer NOT NULL DEFAULT 0 CHECK (skipped_rows >= 0),
  rejected_rows integer NOT NULL DEFAULT 0 CHECK (rejected_rows >= 0),
  status text NOT NULL DEFAULT 'preview' CHECK (status IN ('preview','completed','partial','failed')),
  summary jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (source_period_end IS NULL OR source_period_start IS NULL OR source_period_end >= source_period_start)
);
CREATE UNIQUE INDEX import_batches_checksum_uidx ON public.import_batches(file_checksum, source_type) WHERE file_checksum IS NOT NULL;
CREATE INDEX import_batches_created_at_idx ON public.import_batches(created_at DESC);

CREATE TABLE public.import_issues (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_id uuid NOT NULL REFERENCES public.import_batches(id) ON DELETE CASCADE,
  source_row_number integer,
  severity text NOT NULL CHECK (severity IN ('info','warning','error')),
  field_name text,
  issue_code text NOT NULL,
  message text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX import_issues_batch_idx ON public.import_issues(batch_id, source_row_number);

ALTER TABLE public.customers ALTER COLUMN full_name DROP NOT NULL;
ALTER TABLE public.customers
  ADD COLUMN phone_normalized text,
  ADD COLUMN phone_format_status text,
  ADD COLUMN consent_status text NOT NULL DEFAULT 'unknown' CHECK (consent_status IN ('unknown','opted_in','opted_out','revoked')),
  ADD COLUMN consent_captured_at timestamptz,
  ADD COLUMN consent_source text,
  ADD COLUMN communication_opt_out boolean NOT NULL DEFAULT false,
  ADD COLUMN name_variants text[] NOT NULL DEFAULT '{}'::text[],
  ADD COLUMN order_record_count integer,
  ADD COLUMN value_order_count integer,
  ADD COLUMN total_extracted_order_value numeric(14,2),
  ADD COLUMN average_extracted_order_value numeric(14,2),
  ADD COLUMN first_order_at date,
  ADD COLUMN last_order_at date,
  ADD COLUMN last_value_order_at date,
  ADD COLUMN dominant_order_type text,
  ADD COLUMN customer_status text,
  ADD COLUMN value_segment text,
  ADD COLUMN frequency_segment text,
  ADD COLUMN lifecycle_stage text,
  ADD COLUMN lead_count integer,
  ADD COLUMN lead_sources text[] NOT NULL DEFAULT '{}'::text[],
  ADD COLUMN product_interests text[] NOT NULL DEFAULT '{}'::text[],
  ADD COLUMN last_lead_at date,
  ADD COLUMN lead_value_recorded numeric(14,2),
  ADD COLUMN source_population text NOT NULL DEFAULT 'manual',
  ADD COLUMN source_file text,
  ADD COLUMN source_record_id text,
  ADD COLUMN import_batch_id uuid REFERENCES public.import_batches(id),
  ADD COLUMN data_source_status text NOT NULL DEFAULT 'unverified' CHECK (data_source_status IN ('unverified','partially_verified','verified'));
CREATE UNIQUE INDEX customers_phone_normalized_uidx ON public.customers(phone_normalized) WHERE phone_normalized IS NOT NULL;
CREATE INDEX customers_value_segment_idx ON public.customers(value_segment, frequency_segment);
CREATE INDEX customers_source_population_idx ON public.customers(source_population);

ALTER TABLE public.leads
  ADD COLUMN customer_id uuid REFERENCES public.customers(id),
  ADD COLUMN lead_name text,
  ADD COLUMN phone_raw text,
  ADD COLUMN phone_normalized text,
  ADD COLUMN phone_format_status text,
  ADD COLUMN lead_date date,
  ADD COLUMN lead_date_raw text,
  ADD COLUMN branch_code text,
  ADD COLUMN assigned_admin text,
  ADD COLUMN product_interest text,
  ADD COLUMN source_status text,
  ADD COLUMN status_summary text,
  ADD COLUMN closing_date date,
  ADD COLUMN closing_amount numeric(14,2),
  ADD COLUMN closing_value_recorded numeric(14,2),
  ADD COLUMN influencer_redemption text,
  ADD COLUMN follow_up_h1 text,
  ADD COLUMN follow_up_h2 text,
  ADD COLUMN follow_up_h3 text,
  ADD COLUMN notes text,
  ADD COLUMN source_file text,
  ADD COLUMN source_page integer,
  ADD COLUMN source_row_number integer,
  ADD COLUMN source_record_id text,
  ADD COLUMN data_validation_status text NOT NULL DEFAULT 'unverified' CHECK (data_validation_status IN ('unverified','needs_review','partially_valid','validated')),
  ADD COLUMN import_batch_id uuid REFERENCES public.import_batches(id);
CREATE UNIQUE INDEX leads_source_record_uidx ON public.leads(source_record_id) WHERE source_record_id IS NOT NULL;
CREATE INDEX leads_customer_date_idx ON public.leads(customer_id, lead_date DESC);
CREATE INDEX leads_branch_status_idx ON public.leads(branch_code, status_summary);

ALTER TABLE public.transactions
  ADD COLUMN source_record_id text,
  ADD COLUMN source_page integer,
  ADD COLUMN source_order_number text,
  ADD COLUMN source_row_number integer,
  ADD COLUMN product_notes text,
  ADD COLUMN payment_status text,
  ADD COLUMN order_status text,
  ADD COLUMN order_type text,
  ADD COLUMN phone_normalized text,
  ADD COLUMN phone_format_status text,
  ADD COLUMN source_amount numeric(14,2),
  ADD COLUMN financial_reconciliation_status text NOT NULL DEFAULT 'unreconciled' CHECK (financial_reconciliation_status IN ('unreconciled','needs_review','reconciled','excluded')),
  ADD COLUMN revenue_eligible boolean NOT NULL DEFAULT false,
  ADD COLUMN source_file text,
  ADD COLUMN import_batch_id uuid REFERENCES public.import_batches(id);
CREATE UNIQUE INDEX transactions_source_record_uidx ON public.transactions(source_record_id) WHERE source_record_id IS NOT NULL;
CREATE INDEX transactions_reconciliation_idx ON public.transactions(financial_reconciliation_status, revenue_eligible);
CREATE INDEX transactions_branch_date_idx ON public.transactions(branch_code, transaction_date DESC);

ALTER TABLE public.content_metrics
  ADD COLUMN account_id text,
  ADD COLUMN account_username text,
  ADD COLUMN account_type text NOT NULL DEFAULT 'brand' CHECK (account_type IN ('brand','creator','other')),
  ADD COLUMN caption text,
  ADD COLUMN duration_seconds integer,
  ADD COLUMN follows bigint NOT NULL DEFAULT 0 CHECK (follows >= 0),
  ADD COLUMN metric_period text NOT NULL DEFAULT 'lifetime',
  ADD COLUMN source_file text,
  ADD COLUMN source_row_number integer,
  ADD COLUMN import_batch_id uuid REFERENCES public.import_batches(id);
CREATE INDEX content_metrics_account_date_idx ON public.content_metrics(account_username, published_at DESC);
CREATE INDEX content_metrics_account_type_idx ON public.content_metrics(account_type, published_at DESC);

ALTER TABLE public.campaigns
  ADD COLUMN source_status text,
  ADD COLUMN validation_status text NOT NULL DEFAULT 'needs_review' CHECK (validation_status IN ('needs_review','validated','rejected')),
  ADD COLUMN period_label text,
  ADD COLUMN source_file text,
  ADD COLUMN source_row_number integer,
  ADD COLUMN import_batch_id uuid REFERENCES public.import_batches(id);

ALTER TABLE public.memberships
  ADD COLUMN external_member_id text,
  ADD COLUMN phone_normalized text,
  ADD COLUMN status_source text,
  ADD COLUMN consent_status text NOT NULL DEFAULT 'unknown' CHECK (consent_status IN ('unknown','opted_in','opted_out','revoked')),
  ADD COLUMN source_file text,
  ADD COLUMN source_record_id text,
  ADD COLUMN data_validation_status text NOT NULL DEFAULT 'unverified' CHECK (data_validation_status IN ('unverified','needs_review','validated')),
  ADD COLUMN import_batch_id uuid REFERENCES public.import_batches(id);
CREATE UNIQUE INDEX memberships_external_member_uidx ON public.memberships(external_member_id) WHERE external_member_id IS NOT NULL;
CREATE UNIQUE INDEX memberships_source_record_uidx ON public.memberships(source_record_id) WHERE source_record_id IS NOT NULL;

CREATE TABLE public.promotions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  promo_code text,
  campaign_id uuid REFERENCES public.campaigns(id),
  description text NOT NULL,
  start_date date,
  end_date date,
  product_scope text,
  branch_channel text,
  target_segment text,
  quota_distributed integer,
  codes_used integer,
  redemption_count integer,
  actual_discount_amount numeric(14,2),
  attributed_net_revenue numeric(14,2),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','planned','active','ended','needs_validation')),
  validation_status text NOT NULL DEFAULT 'needs_review' CHECK (validation_status IN ('needs_review','validated','rejected')),
  source_file text,
  source_row_number integer,
  source_record_id text,
  import_batch_id uuid REFERENCES public.import_batches(id),
  notes text,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (end_date IS NULL OR start_date IS NULL OR end_date >= start_date)
);
CREATE UNIQUE INDEX promotions_source_record_uidx ON public.promotions(source_record_id) WHERE source_record_id IS NOT NULL;
CREATE INDEX promotions_campaign_idx ON public.promotions(campaign_id);

CREATE TABLE public.marketing_cost_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cost_code text UNIQUE,
  cost_date date,
  period_label text,
  campaign_id uuid REFERENCES public.campaigns(id),
  category text NOT NULL,
  description text NOT NULL,
  business_unit text,
  branch_code text,
  vendor text,
  planned_amount numeric(14,2),
  actual_amount numeric(14,2),
  is_marketing_cost boolean,
  approval_status text,
  reconciliation_status text NOT NULL DEFAULT 'needs_validation' CHECK (reconciliation_status IN ('planned','needs_validation','unreconciled','reconciled','excluded')),
  evidence_reference text,
  source_file text,
  source_row_number integer,
  source_record_id text,
  import_batch_id uuid REFERENCES public.import_batches(id),
  notes text,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (planned_amount IS NULL OR planned_amount >= 0),
  CHECK (actual_amount IS NULL OR actual_amount >= 0)
);
CREATE UNIQUE INDEX marketing_costs_source_record_uidx ON public.marketing_cost_records(source_record_id) WHERE source_record_id IS NOT NULL;
CREATE INDEX marketing_costs_reconciliation_idx ON public.marketing_cost_records(reconciliation_status, cost_date);

CREATE TABLE public.baseline_metrics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  metric_code text NOT NULL,
  metric_name text NOT NULL,
  period_start date NOT NULL,
  period_end date NOT NULL,
  metric_value numeric(18,4),
  unit text NOT NULL,
  data_status text NOT NULL CHECK (data_status IN ('reported','calculated','unverified','not_available')),
  source_file text NOT NULL,
  source_reference text,
  notes text,
  source_record_id text,
  import_batch_id uuid REFERENCES public.import_batches(id),
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(metric_code, period_start, period_end, source_file),
  CHECK (period_end >= period_start)
);
CREATE INDEX baseline_metrics_period_idx ON public.baseline_metrics(period_start, period_end, metric_code);

CREATE TABLE public.customer_interactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid REFERENCES public.customers(id),
  lead_id uuid REFERENCES public.leads(id),
  owner_user_id uuid REFERENCES auth.users(id),
  channel text NOT NULL CHECK (channel IN ('whatsapp','phone','email','in_person','instagram','facebook','marketplace','other')),
  direction text NOT NULL CHECK (direction IN ('inbound','outbound')),
  interaction_type text NOT NULL DEFAULT 'follow_up' CHECK (interaction_type IN ('follow_up','complaint','order_update','post_purchase','reactivation','inquiry','other')),
  summary text NOT NULL,
  outcome text,
  next_follow_up_at timestamptz,
  consent_checked boolean NOT NULL DEFAULT false,
  occurred_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES auth.users(id),
  import_batch_id uuid REFERENCES public.import_batches(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (customer_id IS NOT NULL OR lead_id IS NOT NULL)
);
CREATE INDEX customer_interactions_customer_date_idx ON public.customer_interactions(customer_id, occurred_at DESC);
CREATE INDEX customer_interactions_owner_followup_idx ON public.customer_interactions(owner_user_id, next_follow_up_at);

CREATE TABLE public.integration_connections (
  provider text PRIMARY KEY,
  display_name text NOT NULL,
  status text NOT NULL DEFAULT 'not_connected' CHECK (status IN ('not_connected','needs_action','connected','error','disabled')),
  external_account_id text,
  account_label text,
  granted_scopes text[] NOT NULL DEFAULT '{}'::text[],
  last_synced_at timestamptz,
  last_sync_status text,
  last_error text,
  config jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.integration_sync_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider text NOT NULL REFERENCES public.integration_connections(provider),
  started_at timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz,
  status text NOT NULL CHECK (status IN ('queued','running','success','partial','failed')),
  records_fetched integer NOT NULL DEFAULT 0,
  records_created integer NOT NULL DEFAULT 0,
  records_updated integer NOT NULL DEFAULT 0,
  records_skipped integer NOT NULL DEFAULT 0,
  error_summary text,
  initiated_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX integration_sync_logs_provider_idx ON public.integration_sync_logs(provider, started_at DESC);

ALTER TABLE public.import_batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.import_issues ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.promotions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.marketing_cost_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.baseline_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_interactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.integration_connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.integration_sync_logs ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE ON public.import_batches, public.import_issues,
  public.promotions, public.marketing_cost_records, public.baseline_metrics,
  public.customer_interactions, public.integration_connections, public.integration_sync_logs
TO authenticated;
GRANT ALL PRIVILEGES ON public.import_batches, public.import_issues,
  public.promotions, public.marketing_cost_records, public.baseline_metrics,
  public.customer_interactions, public.integration_connections, public.integration_sync_logs
TO service_role;
REVOKE ALL PRIVILEGES ON public.import_batches, public.import_issues,
  public.promotions, public.marketing_cost_records, public.baseline_metrics,
  public.customer_interactions, public.integration_connections, public.integration_sync_logs
FROM anon;
REVOKE DELETE, TRUNCATE, TRIGGER, REFERENCES ON public.import_batches, public.import_issues,
  public.promotions, public.marketing_cost_records, public.baseline_metrics,
  public.customer_interactions, public.integration_connections, public.integration_sync_logs
FROM authenticated;

CREATE POLICY import_batches_read_management ON public.import_batches FOR SELECT TO authenticated
  USING (private.has_any_app_role(ARRAY['management']::public.app_role[]));
CREATE POLICY import_batches_insert_management ON public.import_batches FOR INSERT TO authenticated
  WITH CHECK (private.has_any_app_role(ARRAY['management']::public.app_role[]));
CREATE POLICY import_batches_update_management ON public.import_batches FOR UPDATE TO authenticated
  USING (private.has_any_app_role(ARRAY['management']::public.app_role[]))
  WITH CHECK (private.has_any_app_role(ARRAY['management']::public.app_role[]));

CREATE POLICY import_issues_read_management ON public.import_issues FOR SELECT TO authenticated
  USING (private.has_any_app_role(ARRAY['management']::public.app_role[]));
CREATE POLICY import_issues_insert_management ON public.import_issues FOR INSERT TO authenticated
  WITH CHECK (private.has_any_app_role(ARRAY['management']::public.app_role[]));

CREATE POLICY promotions_read_staff ON public.promotions FOR SELECT TO authenticated
  USING (private.has_any_app_role(ARRAY['team','spv','management']::public.app_role[]));
CREATE POLICY promotions_write_supervisor ON public.promotions FOR INSERT TO authenticated
  WITH CHECK (private.has_any_app_role(ARRAY['spv','management']::public.app_role[]));
CREATE POLICY promotions_update_supervisor ON public.promotions FOR UPDATE TO authenticated
  USING (private.has_any_app_role(ARRAY['spv','management']::public.app_role[]))
  WITH CHECK (private.has_any_app_role(ARRAY['spv','management']::public.app_role[]));

CREATE POLICY marketing_costs_read_supervisor ON public.marketing_cost_records FOR SELECT TO authenticated
  USING (private.has_any_app_role(ARRAY['spv','management']::public.app_role[]));
CREATE POLICY marketing_costs_insert_supervisor ON public.marketing_cost_records FOR INSERT TO authenticated
  WITH CHECK (private.has_any_app_role(ARRAY['spv','management']::public.app_role[]));
CREATE POLICY marketing_costs_update_supervisor ON public.marketing_cost_records FOR UPDATE TO authenticated
  USING (private.has_any_app_role(ARRAY['spv','management']::public.app_role[]))
  WITH CHECK (private.has_any_app_role(ARRAY['spv','management']::public.app_role[]));

CREATE POLICY baseline_metrics_read_staff ON public.baseline_metrics FOR SELECT TO authenticated
  USING (private.has_any_app_role(ARRAY['team','spv','management']::public.app_role[]));
CREATE POLICY baseline_metrics_write_management ON public.baseline_metrics FOR INSERT TO authenticated
  WITH CHECK (private.has_any_app_role(ARRAY['management']::public.app_role[]));
CREATE POLICY baseline_metrics_update_management ON public.baseline_metrics FOR UPDATE TO authenticated
  USING (private.has_any_app_role(ARRAY['management']::public.app_role[]))
  WITH CHECK (private.has_any_app_role(ARRAY['management']::public.app_role[]));

CREATE POLICY customer_interactions_read_assigned_or_supervisor ON public.customer_interactions FOR SELECT TO authenticated
  USING (owner_user_id = (SELECT auth.uid()) OR private.has_any_app_role(ARRAY['spv','management']::public.app_role[]));
CREATE POLICY customer_interactions_insert_owner_or_management ON public.customer_interactions FOR INSERT TO authenticated
  WITH CHECK (
    (owner_user_id = (SELECT auth.uid()) AND private.has_any_app_role(ARRAY['team','spv']::public.app_role[]))
    OR private.has_any_app_role(ARRAY['management']::public.app_role[])
  );
CREATE POLICY customer_interactions_update_owner_or_supervisor ON public.customer_interactions FOR UPDATE TO authenticated
  USING (owner_user_id = (SELECT auth.uid()) OR private.has_any_app_role(ARRAY['spv','management']::public.app_role[]))
  WITH CHECK (owner_user_id = (SELECT auth.uid()) OR private.has_any_app_role(ARRAY['spv','management']::public.app_role[]));

CREATE POLICY integration_connections_read_supervisor ON public.integration_connections FOR SELECT TO authenticated
  USING (private.has_any_app_role(ARRAY['spv','management']::public.app_role[]));
CREATE POLICY integration_connections_insert_management ON public.integration_connections FOR INSERT TO authenticated
  WITH CHECK (private.has_any_app_role(ARRAY['management']::public.app_role[]));
CREATE POLICY integration_connections_update_management ON public.integration_connections FOR UPDATE TO authenticated
  USING (private.has_any_app_role(ARRAY['management']::public.app_role[]))
  WITH CHECK (private.has_any_app_role(ARRAY['management']::public.app_role[]));

CREATE POLICY integration_sync_logs_read_supervisor ON public.integration_sync_logs FOR SELECT TO authenticated
  USING (private.has_any_app_role(ARRAY['spv','management']::public.app_role[]));
CREATE POLICY integration_sync_logs_insert_management ON public.integration_sync_logs FOR INSERT TO authenticated
  WITH CHECK (private.has_any_app_role(ARRAY['management']::public.app_role[]));
