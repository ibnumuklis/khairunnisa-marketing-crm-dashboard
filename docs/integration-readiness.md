# External Integration Readiness

Product scope: Internal Marketing & CRM Dashboard for Khairunnisa.

## Current connection state

Eight provider records are registered in Supabase `integration_connections`. All are currently `needs_action`; no live external synchronization has been verified.

| Provider | Intended data | Current state | Required before live sync |
|---|---|---|---|
| iPOS 5 Professional | Transactions, discount, branch, product, customer reference | Needs action | Verify exact iPOS edition/version, supported API or export format, sample file, transaction ID uniqueness, branch mapping, reconciliation rules |
| Meta Graph API / Instagram | Reach, impressions, views, likes, comments, shares, saves, publishing metadata | Needs action | Meta Business authorization, Instagram Professional account, Meta Developer App, approved permissions, token lifecycle and account scope |
| Metricool | Social account and post performance | Needs action | Confirm correct Khairunnisa brand, account ownership, API access/plan, authorized API credentials, account mapping |
| WhatsApp Business Cloud API | Opt-in status, templates, delivery and response events | Needs action | Official WhatsApp Business Account, business phone number, Meta App, approved templates, webhook, opt-in/opt-out policy |
| Google Analytics 4 | Website traffic and conversions | Needs action | GA4 Property ID, OAuth/API credentials, correct property access, event and conversion mapping |
| Google Ads | Spend, clicks, impressions, conversions | Needs action | Customer ID, Developer Token, OAuth credentials, account-level access and conversion definitions |
| Membership source | Member identity, tier, status, join date, source and member transactions | Needs action | Individual member roster, member code, customer matching key, status definitions, duplicate rules and transaction export |
| Finance / Accounting | Approved budgets, commitments, actual expenses | Needs action | Approved chart of accounts, cost-centre mapping, evidence links, source of truth, reconciliation and approval policy |

## Integration rules
- Use server-side secrets only; never place access tokens, refresh tokens, API keys, or client secrets in browser-readable tables or public repository files.
- Use read-only scopes unless a write operation is explicitly required and approved.
- Sync idempotently with stable external IDs and timestamps.
- Log provider, account, sync time, record counts, failures, and reconciliation outcomes.
- Never assume a marketing campaign caused a transaction without an agreed attribution rule.
- Use staging/test accounts before Production credentials.
- Do not copy personal data to Preview deployments.
- For WhatsApp and other outbound channels, require verifiable customer consent and enforce opt-out.
- Treat all historical order values as unreconciled until matched to POS/finance records.
- Do not label a provider `connected` until a test synchronization has succeeded and its account identity is verified.

## Current implementation boundary
The application contains an integration status center and database registry/sync-log structures. Provider-specific OAuth callbacks, token refresh, webhook handlers, and scheduled synchronization workers are not yet active. They must be implemented and tested after the relevant provider accounts and credentials are authorized.
