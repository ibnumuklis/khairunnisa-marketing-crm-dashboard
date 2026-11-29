# Data Privacy & Access Administration

## Repository and source code
This application contains a customer CRM data model. Keep the repository private and restrict access to named maintainers. Do not store production exports, customer lists, passwords, API tokens, or service-role keys in Git.

## Safe staging mode

The current Supabase project is treated as shared/unisolated. Until a separate staging project is provisioned and verified:
- The JSON Data Pack Validator runs locally in the browser only; it does not upload source rows or write to Supabase.
- Authenticated INSERT, UPDATE, DELETE, and TRUNCATE privileges are revoked across public tables. SELECT remains available.
- Application server actions reject writes unless the environment is explicitly marked as staging and the configured staging project ref exactly matches the connected Supabase URL. The current shared project ref is hard-blocked.
- The `admin-users` Edge Function permits read-only listing but rejects invite/update/deactivate mutations on the current shared project.
- Do not place customer exports, member rosters, transaction files, or other personal data in Preview deployments.

To enable CRUD testing later, first provision a distinct Supabase staging project. Set server-only `APP_DATA_ENV=staging` and `STAGING_SUPABASE_PROJECT_REF=<the isolated staging project ref>` only in the Preview environment. For admin account mutations, additionally set `ALLOW_STAGING_ADMIN_MUTATIONS=true` as an Edge Function secret in that staging project. Never configure these flags to point to the current shared project or Production.

## Customer data
- Collect only data needed for a defined marketing/CRM purpose and with a lawful basis.
- Record source and consent/communication preferences before sending marketing messages.
- Limit customer personal-data access to assigned Team members and authorized SPV/Management.
- Prefer aggregated reporting for Management views.
- Define retention, correction, deletion, and opt-out workflows before live CRM launch.
- Never use real customer records in preview or development environments.

## User provisioning
1. Invite/create the staff user in Supabase Authentication > Users.
2. Copy the Auth user's UUID from the Auth user detail.
3. Assign a role from Supabase SQL Editor as an administrator:

```sql
insert into public.user_roles (user_id, role, display_name, is_active)
values ('<AUTH_USER_UUID>', 'team', '<DISPLAY_NAME>', true)
on conflict (user_id) do update
set role = excluded.role,
    display_name = excluded.display_name,
    is_active = excluded.is_active,
    updated_at = now();
```

Allowed roles: `team`, `spv`, `management`. Assign Management only to specifically authorized personnel. This operation must be performed by a trusted administrator, not from the browser.

## Deactivation
Set `is_active=false` in the role record and revoke active Supabase sessions for the user when immediate access revocation is required. Existing JWTs may remain valid until refreshed/expired; do not treat role deactivation alone as instantaneous token revocation.

## Go-live checklist
- [ ] GitHub repository visibility is Private and collaborator access is reviewed.
- [ ] Supabase Auth email/redirect and MFA policies are reviewed.
- [ ] Named user accounts and role assignments are approved.
- [ ] RLS is tested with separate Team, SPV, and Management accounts.
- [ ] Vercel environment variables are configured without exposing service secrets.
- [ ] Privacy notice, lawful basis, retention, and opt-out processes are approved.
- [ ] Data imports are tested against a separate staging copy and reconciled.
- [ ] Safe-mode write locks are removed only from the isolated staging project after synthetic RLS/CRUD tests pass.
- [ ] Backup and recovery procedure is tested.
