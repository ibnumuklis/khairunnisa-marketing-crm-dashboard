# External Integration Readiness

No third-party integration is active in this foundation. Each connection must be separately authorized and tested.

| Source | Intended data | Required before implementation |
|---|---|---|
| POS / iPOS | Transactions, discount, branch, product, customer reference | API/export access, field mapping, transaction ID uniqueness, sync schedule, reconciliation rules |
| Meta Business Suite / Instagram | Reach, impressions, views, likes, comments, shares, saves, publishing metadata | Business account authorization, approved permissions, connected Meta app or Metricool connector, account scope |
| WhatsApp Business | Opt-in status, message templates, delivery and response events | Official WhatsApp Business Platform account, template approvals, consent/opt-out policy, API credentials |
| Membership platform | Member identity, tier, status, join date, source | API/export contract, customer matching key, duplicate handling |
| Finance/accounting | Approved budgets, commitments, actual expenses | Approved chart of accounts, cost-centre mapping, source of truth, reconciliation and approval policy |

## Integration rules
- Use server-side secrets only.
- Use read-only scopes unless a write operation is explicitly required and approved.
- Sync idempotently with external IDs and timestamps.
- Log source, sync time, record counts, failures, and reconciliation results.
- Never assume a marketing campaign caused a transaction without an agreed attribution rule.
- Use staging/test accounts before production credentials.
- Do not copy personal data to preview deployments.
