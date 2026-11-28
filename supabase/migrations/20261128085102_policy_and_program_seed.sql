-- Tighten policy structure and seed the six agreed strategic programs.
drop policy if exists "programs_write_spv_management" on public.programs;
drop policy if exists "kpi_definitions_write_spv_management" on public.kpi_definitions;
drop policy if exists "campaigns_write_spv_management" on public.campaigns;
drop policy if exists "kpi_actuals_write_supervisor" on public.kpi_actuals;
drop policy if exists "content_metrics_write_supervisor" on public.content_metrics;
drop policy if exists "budgets_write_supervisor" on public.budgets;
drop policy if exists "expenses_write_supervisor" on public.expense_transactions;
drop policy if exists "memberships_write_supervisor" on public.memberships;
drop policy if exists "transactions_write_supervisor" on public.transactions;

create policy "programs_insert_spv_management" on public.programs for insert to authenticated with check (private.has_any_app_role(array['spv','management']::public.app_role[]));
create policy "programs_update_spv_management" on public.programs for update to authenticated using (private.has_any_app_role(array['spv','management']::public.app_role[])) with check (private.has_any_app_role(array['spv','management']::public.app_role[]));
create policy "programs_delete_spv_management" on public.programs for delete to authenticated using (private.has_any_app_role(array['spv','management']::public.app_role[]));

create policy "kpi_definitions_insert_spv_management" on public.kpi_definitions for insert to authenticated with check (private.has_any_app_role(array['spv','management']::public.app_role[]));
create policy "kpi_definitions_update_spv_management" on public.kpi_definitions for update to authenticated using (private.has_any_app_role(array['spv','management']::public.app_role[])) with check (private.has_any_app_role(array['spv','management']::public.app_role[]));
create policy "kpi_definitions_delete_spv_management" on public.kpi_definitions for delete to authenticated using (private.has_any_app_role(array['spv','management']::public.app_role[]));

create policy "campaigns_insert_spv_management" on public.campaigns for insert to authenticated with check (private.has_any_app_role(array['spv','management']::public.app_role[]));
create policy "campaigns_update_spv_management" on public.campaigns for update to authenticated using (private.has_any_app_role(array['spv','management']::public.app_role[])) with check (private.has_any_app_role(array['spv','management']::public.app_role[]));
create policy "campaigns_delete_spv_management" on public.campaigns for delete to authenticated using (private.has_any_app_role(array['spv','management']::public.app_role[]));

create policy "kpi_actuals_insert_supervisor" on public.kpi_actuals for insert to authenticated with check (private.has_any_app_role(array['spv','management']::public.app_role[]));
create policy "kpi_actuals_update_supervisor" on public.kpi_actuals for update to authenticated using (private.has_any_app_role(array['spv','management']::public.app_role[])) with check (private.has_any_app_role(array['spv','management']::public.app_role[]));
create policy "content_metrics_insert_supervisor" on public.content_metrics for insert to authenticated with check (private.has_any_app_role(array['spv','management']::public.app_role[]));
create policy "content_metrics_update_supervisor" on public.content_metrics for update to authenticated using (private.has_any_app_role(array['spv','management']::public.app_role[])) with check (private.has_any_app_role(array['spv','management']::public.app_role[]));
create policy "budgets_insert_supervisor" on public.budgets for insert to authenticated with check (private.has_any_app_role(array['spv','management']::public.app_role[]));
create policy "budgets_update_supervisor" on public.budgets for update to authenticated using (private.has_any_app_role(array['spv','management']::public.app_role[])) with check (private.has_any_app_role(array['spv','management']::public.app_role[]));
create policy "expenses_insert_supervisor" on public.expense_transactions for insert to authenticated with check (private.has_any_app_role(array['spv','management']::public.app_role[]));
create policy "expenses_update_supervisor" on public.expense_transactions for update to authenticated using (private.has_any_app_role(array['spv','management']::public.app_role[])) with check (private.has_any_app_role(array['spv','management']::public.app_role[]));
create policy "memberships_insert_supervisor" on public.memberships for insert to authenticated with check (private.has_any_app_role(array['spv','management']::public.app_role[]));
create policy "memberships_update_supervisor" on public.memberships for update to authenticated using (private.has_any_app_role(array['spv','management']::public.app_role[])) with check (private.has_any_app_role(array['spv','management']::public.app_role[]));
create policy "transactions_insert_supervisor" on public.transactions for insert to authenticated with check (private.has_any_app_role(array['spv','management']::public.app_role[]));
create policy "transactions_update_supervisor" on public.transactions for update to authenticated using (private.has_any_app_role(array['spv','management']::public.app_role[])) with check (private.has_any_app_role(array['spv','management']::public.app_role[]));

create index if not exists action_plans_created_by_idx on public.action_plans(created_by);
create index if not exists action_plans_related_activity_idx on public.action_plans(related_activity_id);
create index if not exists action_plans_related_program_idx on public.action_plans(related_program_id);
create index if not exists activities_created_by_idx on public.activities(created_by);
create index if not exists audit_logs_actor_idx on public.audit_logs(actor_user_id);
create index if not exists budgets_approved_by_idx on public.budgets(approved_by);
create index if not exists campaigns_created_by_idx on public.campaigns(created_by);
create index if not exists expenses_activity_idx on public.expense_transactions(activity_id);
create index if not exists expenses_budget_idx on public.expense_transactions(budget_id);
create index if not exists expenses_entered_by_idx on public.expense_transactions(entered_by);
create index if not exists expenses_validated_by_idx on public.expense_transactions(validated_by);
create index if not exists kpi_actuals_entered_by_idx on public.kpi_actuals(entered_by);
create index if not exists kpi_actuals_validated_by_idx on public.kpi_actuals(validated_by);
create index if not exists kpi_definitions_program_idx on public.kpi_definitions(program_id);
create index if not exists leads_owner_idx on public.leads(owner_user_id);
create index if not exists memberships_customer_idx on public.memberships(customer_id);
create index if not exists transactions_campaign_idx on public.transactions(campaign_id);
create index if not exists transactions_customer_idx on public.transactions(customer_id);

insert into public.programs (code,name,objective) values
('MCM-01','Brand Communication & Digital Marketing','Memperkuat brand, komunikasi digital, kualitas konten, dan jangkauan audiens.'),
('MCM-02','Integrated Campaign & Store Activation','Mengelola campaign promosi dan aktivasi cabang yang terukur terhadap hasil bisnis.'),
('MCM-03','CRM & Customer Retention Management','Meningkatkan kualitas database, komunikasi pelanggan, retensi, dan pembelian ulang.'),
('MCM-04','Customer Acquisition, Membership & Partnership','Mengembangkan akuisisi pelanggan, membership, referral, dan kemitraan.'),
('MCM-05','Market & Customer Intelligence','Menghasilkan insight pelanggan, kompetitor, kebutuhan pasar, dan lost sales.'),
('MCM-06','Marketing Performance & Business Analytics','Menyediakan pengukuran KPI, analisis kinerja, dan pelaporan manajemen.')
on conflict (code) do nothing;

insert into public.budgets (program_id,fiscal_year,approved_amount,reserve_amount,approval_status)
select id,2027,0,0,'draft' from public.programs
where code in ('MCM-01','MCM-02','MCM-03','MCM-04','MCM-05','MCM-06')
on conflict (program_id,fiscal_year) do nothing;
