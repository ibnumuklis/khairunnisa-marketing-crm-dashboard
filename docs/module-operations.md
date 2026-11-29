# Operational Modules — User Guide

The application exposes eight workspaces under `/modules/<slug>`.

| Workspace | Main records | Intended operating owner |
|---|---|---|
| Program & Activity Tracker | programs, activities | SPV/Management define programs; Team updates assigned activities |
| KPI Management | KPI definitions and actuals | SPV maintains indicators and records/validates performance |
| Campaign Tracker | campaigns and leads | SPV plans campaigns; Team records assigned leads |
| CRM Customer Management | customers and transactions | Team maintains assigned customer records; transactions restricted to SPV/Management |
| Membership & Acquisition | memberships | SPV/Management |
| Content Performance | content_metrics | SPV/Management; manual entry until platform integration is approved |
| Budget Monitoring | budgets and expense_transactions | SPV prepares/records; Management alone approves budgets |
| Evaluation & Reporting | action_plans and summary report | Team records assigned corrective actions; SPV/Management oversees |

## Data entry
- Required fields are marked by browser validation and server-side checks.
- Numeric values are checked for valid number and configured minimum/maximum.
- KPI achievement rate is calculated when target and actual values are supplied.
- Transaction net value defaults to gross less discount when not supplied; discount cannot exceed gross.
- Record ownership is assigned server-side on creation for team-owned activity, lead, customer, and action-plan records.
- Existing ownership is preserved on edit.
- No hard-delete action is exposed. Correct records through editing/status changes to retain traceability.

## Known boundaries
- POS, Meta, WhatsApp, Metricool, membership platform, and finance/POS imports are not connected.
- CSV bulk import/export, automated reconciliation, attachments, and approval notifications remain future work.
- Final KPI targets, annual budget allocations, and named PIC assignments must be supplied/approved by the business owner; the application does not invent them.
- A user must have an Auth account and an active row in `public.user_roles` before access is granted.
