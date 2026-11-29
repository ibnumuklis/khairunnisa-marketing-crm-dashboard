# Implementation Status — Khairunnisa Marketing & CRM

Last reviewed: 29 November 2026  
Product scope: Internal Marketing & CRM Dashboard for Khairunnisa.  
Selected release strategy: Direct production after all release gates pass.  
Branding: Khairunnisa.

## Current verified state

### Repository and deployment
- Repository: `ibnumuklis/khairunnisa-marketing-crm-dashboard`.
- The application source is in `develop`; the default `main` branch currently contains only the initial README and has not been updated with the application.
- Pull request #1 from `develop` to `main` remains unmerged.
- GitHub Actions for the latest reviewed `develop` application changes passed lint, TypeScript typecheck, and Next.js production build.
- Vercel Git status reported a successful Preview build for the latest reviewed `develop` commit.
- Production deployment is not yet verified or released. Do not merge the application into `main` until Production environment variables, repository privacy, and the correct Vercel project/account access are confirmed.
- The Vercel management connector currently cannot enumerate the Khairunnisa project even though GitHub reports a successful Vercel Preview status. Reconnect or authorize the Vercel account that owns the project before managing Production settings through the API.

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
- No baseline import batches have been written to the database yet.

### Implemented application capabilities
- Next.js App Router + TypeScript dashboard.
- Authentication and role-aware access for Team, SPV, and Management.
- Eight operational workspaces: Program & Activity Tracker, KPI Management, Campaign Tracker, CRM Customer Management, Membership & Acquisition, Content Performance, Budget Monitoring, and Evaluation & Reporting.
- Dynamic create/update forms, paginated tables, search, role checks, and server-side validation.
- Management-only user administration through the `admin-users` Edge Function.
- Management-only Data Import Center using version-1 JSON import packs.
- Import support for customers, memberships, leads, transactions, campaigns, promotions, marketing costs, content metrics, and baseline metrics.
- Imported transactions are marked unreconciled and excluded from revenue by default.
- Customer communication consent defaults to `unknown`; outbound marketing is blocked unless `opted_in` evidence is present and no opt-out exists.
- Integration status center exists; it does not itself establish live OAuth/API connections.

## Baseline import preparation

A source-based import pack has been prepared outside the repository:
- 4,504 customer profiles from the order-history extraction workbook.
- 5,474 order-history rows, of which 1,155 contain an extracted source amount and 4,319 have no amount.
- 6 campaign register rows, 3 promotion rows, 4 marketing-cost rows, and 15 baseline metric rows.
- The import pack preserves data-quality notes and source references.
- All imported source amounts remain unreconciled; `gross_amount`, `discount_amount`, and `net_amount` remain NULL until verified against POS/finance.
- Customer consent remains unknown.
- Membership individual records are not included because the available source only reports 300 cards created; no individual member roster was found.
- Instagram reach, engaged accounts, and Jan-Nov publication counts are recorded as not available where no verified account Insights export exists.
- The source order PDF extraction is partial: 100 of 180 pages were processed in the workbook. The resulting data must not be described as a complete customer population.

## External integrations

Eight providers are registered but still require action: iPOS 5 Professional, Meta Graph API/Instagram, Metricool, WhatsApp Business Cloud API, GA4, Google Ads, membership source, and finance/accounting source. No live external sync is currently verified. Provider account authorization, app credentials, scopes, API/export specifications, and test runs remain required.

## Release blockers and remaining work

1. Make the GitHub repository private and review collaborator access before importing production customer data.
2. Upgrade Vercel from Hobby to Pro or move to another commercially permitted host; Vercel Hobby is restricted to personal/non-commercial use.
3. Upgrade Supabase from Free to Pro for a production business database with no inactivity pausing, daily backups, and leaked-password protection; or explicitly accept the Free-plan operational risks and manually maintain backups.
4. Confirm the correct Vercel account/project is connected to the management tooling.
5. Configure `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` for Production (not Preview only).
6. Confirm the Production branch strategy and merge the reviewed application into `main` only after release gates pass.
7. Enable Supabase Auth leaked-password protection after the plan supports it.
8. Perform end-to-end login and RLS tests using separate Team, SPV, and Management accounts.
9. Upload and run the prepared baseline import pack through the Management-only Data Import Center; verify import batches, row counts, duplicates, and import issues.
10. Obtain individual membership roster and verified member transactions before populating member records.
11. Authorize and implement each external integration; run read-only test syncs first.
12. Complete backup/restore test, privacy notice, retention/deletion workflow, monitoring, incident response, and operational user documentation.

## Data protection and financial controls
- No data in Production should be deleted as part of the deployment workflow.
- Do not send marketing messages to records with unknown or revoked consent.
- Do not count extracted order values as revenue until POS/finance reconciliation is complete.
- Do not treat unclassified operating expenses as marketing spend.
- Do not treat draft FY2027 budget values as approved budget.
- No payment gateway or financial transaction processing is enabled or authorized.
