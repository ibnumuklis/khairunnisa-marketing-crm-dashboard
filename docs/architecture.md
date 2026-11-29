# Architecture & Security Baseline

## Application
- Next.js App Router + TypeScript.
- Supabase PostgreSQL and Supabase Auth.
- Vercel deployment target.
- Indonesian UI; reporting year 2027.

## Roles
- team: scoped operational input and read access required for assigned work.
- spv: operational oversight, validation, approval, and evaluation.
- management: organization-wide read access to executive reporting and approved financial summaries.

Role assignment must be stored in a protected server-managed profile/role table. Never authorize using user-editable user_metadata. Enforce access in server-side checks and PostgreSQL RLS.

## Data domains
Programs, activities, KPI definitions and actuals, content performance, campaigns, leads, customers, transactions, memberships, budgets, expense transactions, and action plans.

## Integration boundary
Integrations are disabled until the source system, API availability, credentials, scopes, data ownership, sync cadence, and reconciliation rules are confirmed. Use server-side secrets only. External data imports must be idempotent and auditable.

## Security requirements
- No service-role or secret key in browser bundles or NEXT_PUBLIC variables.
- Enable RLS on every exposed table.
- Explicit grants and least-privilege policies.
- Audit critical changes and approvals.
- Minimize personal data in dashboards; use aggregated data for management views.
- Development fixtures must be synthetic, never real customer data.

## Current state
Initial frontend shell only. Authentication, schema, RLS, live data, integrations, tests, and deployment are not yet implemented.
