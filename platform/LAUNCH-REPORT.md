# Mintfluences launch report

## Implemented

- Consistent Digital Solutions Agency header, case studies using supplied screenshots, lightboxes, two supplied walkthroughs and a project/device preview.
- Device frames display desktop captures. Actual mobile captures were not supplied.
- Expanded service descriptions, founder introduction, starting prices and existing care plans.
- Owner-only media management endpoint and dashboard controls, with private Supabase storage migration.
- Existing inquiry and test deposit endpoints retained.

## Production verification required

- Apply `db/portfolio.sql` to the existing production Supabase project. Configure server-only bindings and owner identity as described in `PHASE1-DEPLOYMENT.md`.
- Verify Turnstile, rate limits, inquiry storage, email delivery and owner authentication against production services. Inquiry submission intentionally fails closed without required bindings.
- Verify Stripe sandbox checkout and signed webhooks. Live payments, balances, invoices and recurring subscriptions are not implemented.
- Scheduling, client portal, comprehensive CRM and finance management remain unimplemented and are not advertised as working.
- Verify authorization and storage uploads with an owner account after configuration. Media removal unpublishes the item; stored files remain available for recovery.
- Review privacy and terms before relying on them for production. No production analytics provider has been configured.
