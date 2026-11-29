# Supabase Setup

Project: `dbfiannawsefzxpvxpik` (organization: Markom Khairunnisa).

Required Vercel/local environment variables:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`

Never expose `service_role` or secret keys in browser code or any `NEXT_PUBLIC_*` variable. If a server-side administrative key is later required, store it only in server environment variables and limit its use to audited server routes/functions.

## Authentication and role provisioning
- Create/invite staff users through a controlled administrator workflow.
- Provision each user's role in `public.user_roles` through a trusted server-side/admin process.
- Role values: `team`, `spv`, `management`.
- No public self-registration or user-controlled role assignment is implemented.
- Role assignment table is not readable/writable through the public Data API; service-side provisioning must be implemented and audited.

## Important before production
- Verify project Data API exposure and explicit grants.
- Verify RLS with real test identities for all three roles.
- Review Auth email/redirect settings.
- Configure Vercel environment variables only after deployment target is approved.
