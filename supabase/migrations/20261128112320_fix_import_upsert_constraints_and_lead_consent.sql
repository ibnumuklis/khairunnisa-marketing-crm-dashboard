-- Ensure PostgREST can infer nullable unique conflict targets for idempotent imports.
DROP INDEX IF EXISTS public.customers_phone_normalized_uidx;
CREATE UNIQUE INDEX customers_phone_normalized_uidx ON public.customers(phone_normalized);

DROP INDEX IF EXISTS public.leads_source_record_uidx;
CREATE UNIQUE INDEX leads_source_record_uidx ON public.leads(source_record_id);

DROP INDEX IF EXISTS public.transactions_source_record_uidx;
CREATE UNIQUE INDEX transactions_source_record_uidx ON public.transactions(source_record_id);

DROP INDEX IF EXISTS public.promotions_source_record_uidx;
CREATE UNIQUE INDEX promotions_source_record_uidx ON public.promotions(source_record_id);

DROP INDEX IF EXISTS public.marketing_costs_source_record_uidx;
CREATE UNIQUE INDEX marketing_costs_source_record_uidx ON public.marketing_cost_records(source_record_id);

DROP INDEX IF EXISTS public.memberships_external_member_uidx;
CREATE UNIQUE INDEX memberships_external_member_uidx ON public.memberships(external_member_id);

DROP INDEX IF EXISTS public.memberships_source_record_uidx;
CREATE UNIQUE INDEX memberships_source_record_uidx ON public.memberships(source_record_id);

ALTER TABLE public.leads
  ADD COLUMN consent_status text NOT NULL DEFAULT 'unknown'
    CHECK (consent_status IN ('unknown','opted_in','opted_out','revoked')),
  ADD COLUMN communication_opt_out boolean NOT NULL DEFAULT false,
  ADD COLUMN consent_captured_at timestamptz,
  ADD COLUMN consent_source text,
  ADD COLUMN lead_status_summary text,
  ADD COLUMN lead_closing_count integer,
  ADD COLUMN lead_value_record_count integer,
  ADD COLUMN lead_value_segment text,
  ADD COLUMN lead_frequency_segment text,
  ADD COLUMN lead_lifecycle_stage text,
  ADD COLUMN related_branches text[] NOT NULL DEFAULT '{}'::text[];

ALTER TABLE public.customers
  ADD COLUMN lead_status_summary text,
  ADD COLUMN lead_closing_count integer,
  ADD COLUMN lead_value_record_count integer,
  ADD COLUMN lead_value_segment text,
  ADD COLUMN lead_frequency_segment text,
  ADD COLUMN lead_lifecycle_stage text,
  ADD COLUMN related_branches text[] NOT NULL DEFAULT '{}'::text[];
