# Implementation Status — Khairunnisa Marketing & CRM

Last reviewed: 29 November 2026  
Product scope: Internal Marketing & CRM Dashboard for Khairunnisa.  
Selected release strategy: Direct production only after all release gates pass; current operating mode is staging/read-only.  
Branding: Khairunnisa.

## Current verified state

### Repository and deployment
- Repository: `ibnumuklis/khairunnisa-marketing-crm-dashboard`.
- The application source is in `develop`; the default `main` branch currently contains only the initial README and has not been updated with the application.
- Pull request #1 from `develop` to `main` remains unmerged.
- GitHub Actions for the latest reviewed `develop` application changes passed lint, TypeScript typecheck, and Next.js production build.
- Vercel Git status reported a successful Preview build for the latest reviewed `develop` commit.
- Production deployment is not yet verified or released. Do not merge the application into `main` until Production environment variables, repository privacy, and the correct Vercel project/account access are confirmed.
- The connected Vercel account currently exposes only `nexora-digital` and `waroeng-suramadu-demo`; the Khairunnisa project is not available for environment-variable inspection or deployment management through this connection. GitHub's Vercel status check for the reviewed Preview commit succeeded, but the actual project settings still need the correct Vercel account connection.

### Supabase
- Project: `dbfiannawsefzxpvxpik`, organization `Markom Khairunnisa`.
- PostgreSQL 17 is active.
- 23 public tables are present; RLS is enabled on all 23.
- Six strategic programs are seeded.
- Six FY2027 budget rows remain `draft`; approved amount remains zero.
- The primary Khairunnisa account has an active `management` role.
- The `admin-users` Edge Function is active and JWT verification is enabled.
- The `transactions` amount fields now allow NULL to distinguish unknown source values from actual zero amounts. Existing rows were not changed by this migration.
- The Supabase organization is currently on the Free plan. Security Advisor reports leaked-password protection disabled; Supabase documentation states this control is available on Pro and above. Health Advisor reports no lints. Performance Advisor reports unused indexes; reassess after real workload rather than removing indexes pre-emptively.
- No baseline import batches have been written to the database.
- Authenticated DML privileges (INSERT/UPDATE/DELETE/TRUNCATE) have been revoked on all public tables as a reversible safe-mode lock; SELECT remains available. The lock is recorded in migration `20261129120238_lock_authenticated_writes_until_isolated_staging`.
- The `admin-users` Edge Function is active at version 4. Its list action remains read-only; invite/update/deactivate actions are blocked on the current shared project. Mutations require an explicitly configured, separate staging project ref.

### Implemented application capabilities
- Next.js App Router + TypeScript dashboard.
- Authentication and role-aware access for Team, SPV, and Management.
- Eight operational workspaces: Program & Activity Tracker, KPI Management, Campaign Tracker, CRM Customer Management, Membership & Acquisition, Content Performance, Budget Monitoring, and Evaluation & Reporting.
- Dynamic create/update forms, paginated tables, search, role checks, and server-side validation.
- Management-only, read-only user directory. Invite/update/deactivate mutations are blocked on the current shared project by the `admin-users` Edge Function.
- Management-only Data Pack Validator using version-1 JSON import packs; validation runs locally in the browser and does not send row values to the application server or Supabase.
- Database import is deliberately disabled until an isolated Supabase staging project is provisioned and verified.
- Future imported transactions must remain unreconciled and excluded from revenue until POS/finance reconciliation is completed.
- Customer communication consent defaults to `unknown`; outbound marketing is blocked unless `opted_in` evidence is present and no opt-out exists.
- Integration status center exists; it does not itself establish live OAuth/API connections.

## Baseline data handling

- Historical baseline source files were reviewed, but no customer, lead, membership, transaction, campaign, content, or financial baseline rows have been imported into Supabase.
- A source-derived package prepared earlier contains personal and commercial records. It remains outside the repository and must not be uploaded to the current shared Supabase project or any Preview deployment.
- The current Data Pack Validator checks JSON version, dataset structure, row shape, and duplicate-key indicators locally in the browser. It does not send row values to the application server or Supabase.
- Automated tests use a synthetic fixture only; test values are not real customer identities or phone numbers.
- The available membership source reports 300 cards created but does not provide an individual member roster. No synthetic member records are to be created to fill that gap.
- The current order-history extraction is incomplete and unreconciled. Do not use it as a complete customer population, final omzet, or recognized revenue.

## External integrations

Eight providers are registered but still require action: iPOS 5 Professional, Meta Graph API/Instagram, Metricool, WhatsApp Business Cloud API, GA4, Google Ads, membership source, and finance/accounting source. No live external sync is currently verified. Provider account authorization, app credentials, scopes, API/export specifications, and test runs remain required.

## Release blockers and remaining work

1. Make the GitHub repository private and review collaborator access before any business/customer data is introduced.
2. Upgrade Vercel from Hobby to Pro or move to another commercially permitted host; Vercel Hobby is restricted to personal/non-commercial use.
3. Upgrade Supabase from Free to Pro for a production business database with no inactivity pausing, daily backups, and leaked-password protection; or explicitly accept the Free-plan operational risks and manually maintain backups.
4. Confirm the correct Vercel account/project is connected to the management tooling.
5. Configure `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` for Production (not Preview only).
6. Confirm the Production branch strategy and merge the reviewed application into `main` only after release gates pass.
7. Enable Supabase Auth leaked-password protection after the plan supports it.
8. Provision separate synthetic Team and SPV test accounts only after an isolated staging project is available; then perform end-to-end login and RLS tests.
9. Keep the baseline import pack out of the current shared project. After isolation, validate a synthetic package first, then conduct a separately approved import rehearsal.
10. Obtain an individual membership roster and verified member transactions before populating member records.
11. Authorize and implement each external integration; run read-only test syncs first.
12. Complete backup/restore test, privacy notice, retention/deletion workflow, monitoring, incident response, and operational user documentation.

## Data protection and financial controls
- No data in Production should be deleted as part of the deployment workflow.
- The current Supabase project is treated as shared/unisolated. Authenticated application writes are blocked at database grants, server actions, and admin Edge Function until a distinct staging project is verified.
- Do not send marketing messages to records with unknown or revoked consent.
- Do not count extracted order values as revenue until POS/finance reconciliation is complete.
- Do not treat unclassified operating expenses as marketing spend.
- Do not treat draft FY2027 budget values as approved budget.
- No payment gateway or financial transaction processing is enabled or authorized.
