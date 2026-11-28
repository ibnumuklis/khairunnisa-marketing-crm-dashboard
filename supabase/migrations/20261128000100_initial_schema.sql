-- Initial schema for Khairunnisa Marketing & CRM Dashboard 2027
create extension if not exists pgcrypto;

create type public.app_role as enum ('team', 'spv', 'management');
create type public.record_status as enum ('planned', 'in_progress', 'completed', 'delayed', 'cancelled');

create table public.user_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role public.app_role not null default 'team',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.programs (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  objective text,
  annual_budget numeric(14,2) not null default 0 check (annual_budget >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.activities (
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null references public.programs(id),
  activity_code text not null unique,
  name text not null,
  description text,
  owner_user_id uuid references auth.users(id),
  start_date date,
  due_date date,
  target_output text,
  actual_output text,
  progress numeric(5,2) not null default 0 check (progress between 0 and 100),
  status public.record_status not null default 'planned',
  evidence_url text,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.kpi_definitions (
  id uuid primary key default gen_random_uuid(),
  program_id uuid references public.programs(id),
  code text not null unique,
  name text not null,
  unit text not null,
  direction text not null default 'higher_is_better' check (direction in ('higher_is_better','lower_is_better')),
  formula_description text,
  target_value numeric(16,2),
  frequency text not null default 'monthly' check (frequency in ('weekly','monthly','quarterly','annual')),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.kpi_actuals (
  id uuid primary key default gen_random_uuid(),
  kpi_id uuid not null references public.kpi_definitions(id),
  period_start date not null,
  period_end date not null,
  target_value numeric(16,2),
  actual_value numeric(16,2),
  achievement_rate numeric(8,2),
  notes text,
  entered_by uuid references auth.users(id),
  validated_by uuid references auth.users(id),
  validated_at timestamptz,
  created_at timestamptz not null default now(),
  unique(kpi_id, period_start, period_end),
  check (period_end >= period_start)
);

create table public.content_metrics (
  id uuid primary key default gen_random_uuid(),
  platform text not null,
  account_name text not null,
  content_url text,
  published_at timestamptz,
  content_type text,
  reach bigint not null default 0 check (reach >= 0),
  impressions bigint not null default 0 check (impressions >= 0),
  views bigint not null default 0 check (views >= 0),
  likes bigint not null default 0 check (likes >= 0),
  comments bigint not null default 0 check (comments >= 0),
  shares bigint not null default 0 check (shares >= 0),
  saves bigint not null default 0 check (saves >= 0),
  source text not null default 'manual',
  external_id text,
  synced_at timestamptz,
  created_at timestamptz not null default now(),
  unique(platform, account_name, external_id)
);

create table public.campaigns (
  id uuid primary key default gen_random_uuid(),
  campaign_code text not null unique,
  name text not null,
  business_unit text,
  objective text,
  start_date date,
  end_date date,
  approved_budget numeric(14,2) not null default 0 check (approved_budget >= 0),
  status public.record_status not null default 'planned',
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_date is null or start_date is null or end_date >= start_date)
);

create table public.leads (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid references public.campaigns(id),
  lead_code text unique,
  owner_user_id uuid references auth.users(id),
  source text,
  business_unit text,
  status text not null default 'new',
  created_at timestamptz not null default now(),
  converted_at timestamptz
);

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  customer_code text not null unique,
  full_name text not null,
  phone text,
  email text,
  customer_type text,
  business_unit text,
  owner_user_id uuid references auth.users(id),
  data_validity text not null default 'unverified' check (data_validity in ('valid','invalid','unverified')),
  first_purchase_at timestamptz,
  last_purchase_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  external_transaction_id text unique,
  customer_id uuid references public.customers(id),
  campaign_id uuid references public.campaigns(id),
  transaction_date timestamptz not null,
  business_unit text,
  branch_code text,
  gross_amount numeric(14,2) not null default 0 check (gross_amount >= 0),
  discount_amount numeric(14,2) not null default 0 check (discount_amount >= 0),
  net_amount numeric(14,2) not null default 0 check (net_amount >= 0),
  contribution_margin numeric(14,2),
  attribution_source text,
  source_system text not null default 'manual',
  synced_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.memberships (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers(id),
  member_code text not null unique,
  joined_at timestamptz not null default now(),
  status text not null default 'active',
  tier text,
  source text,
  created_at timestamptz not null default now()
);

create table public.budgets (
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null references public.programs(id),
  fiscal_year integer not null,
  approved_amount numeric(14,2) not null default 0 check (approved_amount >= 0),
  reserve_amount numeric(14,2) not null default 0 check (reserve_amount >= 0),
  approval_status text not null default 'draft' check (approval_status in ('draft','submitted','approved','rejected')),
  approved_by uuid references auth.users(id),
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  unique(program_id, fiscal_year)
);

create table public.expense_transactions (
  id uuid primary key default gen_random_uuid(),
  budget_id uuid references public.budgets(id),
  program_id uuid not null references public.programs(id),
  activity_id uuid references public.activities(id),
  expense_date date not null,
  description text not null,
  vendor text,
  amount numeric(14,2) not null check (amount >= 0),
  commitment_status text not null default 'actual' check (commitment_status in ('committed','actual','cancelled')),
  evidence_url text,
  entered_by uuid references auth.users(id),
  validated_by uuid references auth.users(id),
  validated_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.action_plans (
  id uuid primary key default gen_random_uuid(),
  related_program_id uuid references public.programs(id),
  related_activity_id uuid references public.activities(id),
  finding text not null,
  root_cause text,
  corrective_action text not null,
  owner_user_id uuid references auth.users(id),
  due_date date,
  status public.record_status not null default 'planned',
  closed_at timestamptz,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

create table public.audit_logs (
  id bigint generated always as identity primary key,
  actor_user_id uuid references auth.users(id),
  action text not null,
  table_name text not null,
  record_id text,
  old_data jsonb,
  new_data jsonb,
  created_at timestamptz not null default now()
);

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create or replace function private.has_any_app_role(allowed_roles public.app_role[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.user_roles ur
    where ur.user_id = (select auth.uid())
      and ur.is_active = true
      and ur.role = any(allowed_roles)
  );
$$;

revoke all on function private.has_any_app_role(public.app_role[]) from public, anon;
grant execute on function private.has_any_app_role(public.app_role[]) to authenticated;

-- Every exposed table is protected by RLS. Policies are intentionally restrictive.
alter table public.user_roles enable row level security;
alter table public.programs enable row level security;
alter table public.activities enable row level security;
alter table public.kpi_definitions enable row level security;
alter table public.kpi_actuals enable row level security;
alter table public.content_metrics enable row level security;
alter table public.campaigns enable row level security;
alter table public.leads enable row level security;
alter table public.customers enable row level security;
alter table public.transactions enable row level security;
alter table public.memberships enable row level security;
alter table public.budgets enable row level security;
alter table public.expense_transactions enable row level security;
alter table public.action_plans enable row level security;
alter table public.audit_logs enable row level security;

-- Role assignments are managed only by trusted server-side administration.
revoke all on public.user_roles from anon, authenticated;
grant all on public.user_roles to service_role;

-- Authenticated users may view program definitions; only SPV/Management can maintain them.
grant select on public.programs, public.kpi_definitions, public.campaigns to authenticated;
grant insert, update, delete on public.programs, public.kpi_definitions, public.campaigns to authenticated;
create policy "programs_read_authenticated" on public.programs for select to authenticated using (private.has_any_app_role(array['team','spv','management']::public.app_role[]));
create policy "programs_write_spv_management" on public.programs for all to authenticated using (private.has_any_app_role(array['spv','management']::public.app_role[])) with check (private.has_any_app_role(array['spv','management']::public.app_role[]));
create policy "kpi_definitions_read_authenticated" on public.kpi_definitions for select to authenticated using (private.has_any_app_role(array['team','spv','management']::public.app_role[]));
create policy "kpi_definitions_write_spv_management" on public.kpi_definitions for all to authenticated using (private.has_any_app_role(array['spv','management']::public.app_role[])) with check (private.has_any_app_role(array['spv','management']::public.app_role[]));
create policy "campaigns_read_authenticated" on public.campaigns for select to authenticated using (private.has_any_app_role(array['team','spv','management']::public.app_role[]));
create policy "campaigns_write_spv_management" on public.campaigns for all to authenticated using (private.has_any_app_role(array['spv','management']::public.app_role[])) with check (private.has_any_app_role(array['spv','management']::public.app_role[]));

-- Operational work is assigned to individual team members; SPV/Management can oversee all.
grant select, insert, update on public.activities, public.leads, public.action_plans to authenticated;
create policy "activities_read_assigned_or_supervisor" on public.activities for select to authenticated using (owner_user_id = (select auth.uid()) or private.has_any_app_role(array['spv','management']::public.app_role[]));
create policy "activities_insert_owner_or_supervisor" on public.activities for insert to authenticated with check ((owner_user_id = (select auth.uid()) and private.has_any_app_role(array['team','spv']::public.app_role[])) or private.has_any_app_role(array['management']::public.app_role[]));
create policy "activities_update_owner_or_supervisor" on public.activities for update to authenticated using (owner_user_id = (select auth.uid()) or private.has_any_app_role(array['spv','management']::public.app_role[])) with check (owner_user_id = (select auth.uid()) or private.has_any_app_role(array['spv','management']::public.app_role[]));
create policy "leads_read_assigned_or_supervisor" on public.leads for select to authenticated using (owner_user_id = (select auth.uid()) or private.has_any_app_role(array['spv','management']::public.app_role[]));
create policy "leads_insert_owner_or_supervisor" on public.leads for insert to authenticated with check ((owner_user_id = (select auth.uid()) and private.has_any_app_role(array['team','spv']::public.app_role[])) or private.has_any_app_role(array['management']::public.app_role[]));
create policy "leads_update_owner_or_supervisor" on public.leads for update to authenticated using (owner_user_id = (select auth.uid()) or private.has_any_app_role(array['spv','management']::public.app_role[])) with check (owner_user_id = (select auth.uid()) or private.has_any_app_role(array['spv','management']::public.app_role[]));
create policy "action_plans_read_assigned_or_supervisor" on public.action_plans for select to authenticated using (owner_user_id = (select auth.uid()) or private.has_any_app_role(array['spv','management']::public.app_role[]));
create policy "action_plans_insert_team_or_supervisor" on public.action_plans for insert to authenticated with check (private.has_any_app_role(array['team','spv','management']::public.app_role[]));
create policy "action_plans_update_assigned_or_supervisor" on public.action_plans for update to authenticated using (owner_user_id = (select auth.uid()) or private.has_any_app_role(array['spv','management']::public.app_role[])) with check (owner_user_id = (select auth.uid()) or private.has_any_app_role(array['spv','management']::public.app_role[]));

-- Content, KPI actuals, and finance records are restricted to SPV/Management for now.
grant select, insert, update on public.kpi_actuals, public.content_metrics, public.budgets, public.expense_transactions to authenticated;
create policy "kpi_actuals_read_supervisor" on public.kpi_actuals for select to authenticated using (private.has_any_app_role(array['spv','management']::public.app_role[]));
create policy "kpi_actuals_write_supervisor" on public.kpi_actuals for all to authenticated using (private.has_any_app_role(array['spv','management']::public.app_role[])) with check (private.has_any_app_role(array['spv','management']::public.app_role[]));
create policy "content_metrics_read_all_staff" on public.content_metrics for select to authenticated using (private.has_any_app_role(array['team','spv','management']::public.app_role[]));
create policy "content_metrics_write_supervisor" on public.content_metrics for all to authenticated using (private.has_any_app_role(array['spv','management']::public.app_role[])) with check (private.has_any_app_role(array['spv','management']::public.app_role[]));
create policy "budgets_read_supervisor" on public.budgets for select to authenticated using (private.has_any_app_role(array['spv','management']::public.app_role[]));
create policy "budgets_write_supervisor" on public.budgets for all to authenticated using (private.has_any_app_role(array['spv','management']::public.app_role[])) with check (private.has_any_app_role(array['spv','management']::public.app_role[]));
create policy "expenses_read_supervisor" on public.expense_transactions for select to authenticated using (private.has_any_app_role(array['spv','management']::public.app_role[]));
create policy "expenses_write_supervisor" on public.expense_transactions for all to authenticated using (private.has_any_app_role(array['spv','management']::public.app_role[])) with check (private.has_any_app_role(array['spv','management']::public.app_role[]));

-- Customer identity and transaction records are sensitive: only SPV/Management or assigned owner.
grant select, insert, update on public.customers, public.memberships, public.transactions to authenticated;
create policy "customers_read_owner_or_supervisor" on public.customers for select to authenticated using (owner_user_id = (select auth.uid()) or private.has_any_app_role(array['spv','management']::public.app_role[]));
create policy "customers_insert_owner_or_supervisor" on public.customers for insert to authenticated with check ((owner_user_id = (select auth.uid()) and private.has_any_app_role(array['team','spv']::public.app_role[])) or private.has_any_app_role(array['management']::public.app_role[]));
create policy "customers_update_owner_or_supervisor" on public.customers for update to authenticated using (owner_user_id = (select auth.uid()) or private.has_any_app_role(array['spv','management']::public.app_role[])) with check (owner_user_id = (select auth.uid()) or private.has_any_app_role(array['spv','management']::public.app_role[]));
create policy "memberships_read_supervisor" on public.memberships for select to authenticated using (private.has_any_app_role(array['spv','management']::public.app_role[]));
create policy "memberships_write_supervisor" on public.memberships for all to authenticated using (private.has_any_app_role(array['spv','management']::public.app_role[])) with check (private.has_any_app_role(array['spv','management']::public.app_role[]));
create policy "transactions_read_supervisor" on public.transactions for select to authenticated using (private.has_any_app_role(array['spv','management']::public.app_role[]));
create policy "transactions_write_supervisor" on public.transactions for all to authenticated using (private.has_any_app_role(array['spv','management']::public.app_role[])) with check (private.has_any_app_role(array['spv','management']::public.app_role[]));

revoke all on public.audit_logs from anon, authenticated;
grant select, insert on public.audit_logs to authenticated;
create policy "audit_logs_read_management" on public.audit_logs for select to authenticated using (private.has_any_app_role(array['management']::public.app_role[]));
create policy "audit_logs_insert_authenticated" on public.audit_logs for insert to authenticated with check (actor_user_id = (select auth.uid()));

create index activities_program_due_idx on public.activities(program_id, due_date);
create index activities_owner_status_idx on public.activities(owner_user_id, status);
create index kpi_actuals_period_idx on public.kpi_actuals(period_start, period_end);
create index content_metrics_published_idx on public.content_metrics(published_at desc);
create index leads_campaign_created_idx on public.leads(campaign_id, created_at desc);
create index customers_owner_last_purchase_idx on public.customers(owner_user_id, last_purchase_at desc);
create index transactions_date_campaign_idx on public.transactions(transaction_date desc, campaign_id);
create index expenses_program_date_idx on public.expense_transactions(program_id, expense_date desc);
create index action_plans_owner_due_idx on public.action_plans(owner_user_id, due_date);
