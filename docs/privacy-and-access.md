# Data Privacy & Access Administration

## Repository and source code
This application contains a customer CRM data model. Keep the repository private and restrict access to named maintainers. Do not store production exports, customer lists, passwords, API tokens, or service-role keys in Git.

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
- [ ] Data imports are tested against a staging copy and reconciled.
- [ ] Backup and recovery procedure is tested.
