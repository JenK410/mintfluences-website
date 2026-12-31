# Mintfluences launch audit

## Scope and deployment
Repository JenK410/mintfluences-website, branch cloudflare-platform. The platform directory builds static pages with Node and Cloudflare Pages Functions. Supabase project wkjyxolecpzsybjrilyo stores records. Stripe and Resend are server-side dependencies. The live site served the previous branch build during initial checks.

## Backup and rollback
A private public-schema data export was saved outside the repository at C:/Users/jenni/Documents/Codex/mintfluences-private-backup/public-data-20261231.json. It contains sensitive data. Keep it private. It is a logical data snapshot, not a complete Supabase backup. Auth users and storage objects require separate provider backups. Restore individual rows only after reviewing their dependencies. Revert the deployment commit to roll back application code. The additive database columns can remain in place.

## Defects and repairs
- Restored the two missing packages and corrected booking and management names.
- Removed automatic fixed referral discounts in favor of owner-approved rates and expiration.
- Restored Basic, Standard, Growth and Premium maintenance prices.
- Completed appointments no longer block availability. Pending holds expire on access and via Stripe expiration events. Active bookings retain a database exclusion constraint.
- Added quote versions, withdrawal, references, owner metrics and an interactive line-item editor.
- Added payment link expiration and webhook expiration handling.
- Added portfolio publication and status controls for custom projects.
- Added owner-only configuration diagnostics. A configured secret is not proof of successful delivery.
- Seeded inactive pricing drafts for owner review.

## Database changes
launch_audit.sql adds booking hold and reminder fields, quote references and versions, referral and feature catalogs, payment refund/dispute fields and event storage. The active booking exclusion constraint excludes completed records. portfolio_publication.sql adds publication and project status. feature_drafts.sql seeds inactive draft prices. No legitimate records were deleted. The QA booking remains in history and can be archived by the owner.

## Configuration
Cloudflare production requires SUPABASE_URL, SUPABASE_SERVICE_KEY, SUPABASE_ANON_KEY, OWNER_USER_ID, TURNSTILE_SITE_KEY, TURNSTILE_SECRET, RESEND_API_KEY, FROM_EMAIL, NOTIFY_EMAIL and CRON_SECRET. Set STRIPE_LIVE_ENABLED=true, STRIPE_LIVE_SECRET and DEVELOPMENT_STRIPE_WEBHOOK_SECRET for live development payments. Configure the Stripe endpoint at https://www.mintfluences.com/api/development-webhook for checkout.session.completed, checkout.session.async_payment_succeeded and checkout.session.expired. For staging use a separate deployment and database with DEVELOPMENT_STRIPE_MODE=test, STRIPE_TEST_ENABLED=true, STRIPE_TEST_SECRET and STRIPE_TEST_WEBHOOK_SECRET. Do not place secrets in source control. Verify the sender domain in Resend.

## Verification and limitations
Build and unit tests are run locally. The live development webhook previously returned 503. Stripe account access through the connector does not establish that Cloudflare has matching keys or webhook secrets. No real charges or client emails were sent for testing. Live Stripe checkout, webhook receipt, email provider acceptance and inbox delivery remain unverified. A full staging browser test is required.

Further work remains for recurring maintenance billing, complete client portal linkage, automatic onboarding, revision and change orders, refundable/disputed payment reconciliation, configurable recurring availability, upgrades, payment link renewal, detailed email provider delivery events, referral limits and full profit protection. The interactive quote editor is a line-item foundation, with internal adjustment calculations awaiting owner configuration and integration. Do not launch paid workflows until these blockers have been validated.

## Follow-up implementation
Paid projects now link to verified client accounts and create onboarding requests. The client workspace supports project requests and owner review. Maintenance offers require authenticated client consent before Stripe subscription checkout. Refund and dispute webhook events update matching project payment records. Recurring Chicago availability supports excluded dates and rejects ambiguous daylight-saving times. The quote calculator includes internal cost floors and explicit rush capacity confirmation. Failed new transactional messages retain a private retry body. Historical messages without bodies require resending from their originating workflow.

The remaining production verification includes Stripe endpoint configuration, subscription lifecycle and renewal reconciliation, provider delivery events, client invitation provisioning, full browser workflows, and real staging payment tests. No live customer transaction was used for QA.
