# Khairunnisa Marketing & CRM Dashboard 2027

Internal web application for Marketing Communication & CRM performance management.

## Planned capabilities

- Role-based access for Team, SPV, and Management
- Program and activity tracking across six strategic programs
- Content, campaign, leads, CRM, membership, and budget monitoring
- KPI calculation, monthly reporting, and corrective-action tracking
- Secure integrations with approved business systems

## Technology direction

- Next.js + TypeScript
- Supabase PostgreSQL, Auth, and Row Level Security
- Vercel deployment

## Development principles

- No production customer data in development fixtures
- Server-side secrets only; never expose service-role keys in browser code
- Every exposed table must have an explicit RLS policy
- External integrations remain disabled until credentials, scopes, and data contracts are verified

## Status

Foundation setup. See `docs/` for architecture and implementation decisions.
