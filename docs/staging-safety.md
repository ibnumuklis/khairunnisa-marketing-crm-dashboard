# Staging Safe Mode — Khairunnisa Marketing & CRM

## Current operating decision

- Hosting remains on free plans; no upgrade or payment is authorized.
- Use the Vercel Preview deployment for interface/build checks only.
- The current Supabase project `dbfiannawsefzxpvxpik` is treated as shared/unisolated, not as an isolated staging database.
- No customer, member, lead, transaction, or financial baseline data is to be imported into this project.
- The current application is read-only for authenticated users.

## Controls already applied

1. Authenticated users retain SELECT access but have INSERT, UPDATE, DELETE, and TRUNCATE revoked on all tables in the public schema. Default privileges for future public tables created by postgres also revoke those write privileges.
2. The database lock is recorded in migration `20261129120238_lock_authenticated_writes_until_isolated_staging`.
3. App server actions require `APP_DATA_ENV=staging`, a server-only `STAGING_SUPABASE_PROJECT_REF` matching the Supabase URL, and a non-Production Vercel deployment. The current shared project ref is explicitly blocked.
4. The `admin-users` Edge Function remains JWT protected. Its read-only `list` action remains available; invite, update, and deactivate require explicit staging flags and a different project ref.
5. The Data Pack Validator runs locally in the browser. It does not send source row values to the application server or Supabase.
6. Synthetic JSON fixture tests run in CI.

## Safe test scope

Allowed now:
- GitHub Actions lint, TypeScript, unit tests, and Next.js production build.
- Preview page rendering, navigation, sign-in screen, and read-only database queries.
- Local JSON package structure validation using synthetic data.
- Read-only review of Supabase schema, RLS policies, advisors, and integration registry.

Not allowed now:
- Importing customer, member, lead, transaction, or financial records.
- CRUD testing against the current Supabase project.
- Inviting, changing, or deactivating user accounts through the current project.
- Outbound WhatsApp, email, social messaging, or any campaign execution.
- Live OAuth/provider sync or finance/POS writeback.
- Production promotion, billing, plan upgrade, or payment.

## Conditions to establish an isolated staging environment

1. Provision a separate Supabase project on the free tier, if account limits permit, and verify its project ref differs from `dbfiannawsefzxpvxpik`.
2. Apply the repository migrations to that project and confirm all public tables have RLS enabled.
3. Configure Vercel Preview variables to point only to that staging project. Do not copy Production secrets into Preview.
4. Set server-only `APP_DATA_ENV=staging` and `STAGING_SUPABASE_PROJECT_REF` to the isolated project ref. Set `ALLOW_STAGING_ADMIN_MUTATIONS=true` only as a secret in the isolated staging Edge Function after access tests are approved.
5. Re-grant authenticated DML privileges only in the isolated staging project, after reviewing the RLS policies and test matrix. Do not reverse the safe-mode migration on the current shared project.
6. Run synthetic Team, SPV, and Management tests, including cross-branch access denial, consent enforcement, import idempotency, and audit logging.
7. Perform a backup/export and restore rehearsal before considering any production data handling.

## Rollback

The current safe-mode database migration changes grants only; it does not delete or modify records. Any future grant restoration must occur only in the separate staging project and must be reviewed against each table's intended role permissions. Do not use a blanket grant on the current shared project.
