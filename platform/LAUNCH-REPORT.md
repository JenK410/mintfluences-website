# Mintfluences launch report

## Production configuration

The site is deployed through Cloudflare Pages. The dedicated Mintfluences Supabase project contains restricted inquiry, payment, portfolio, consultation and workspace tables. Cloudflare stores the server-role and Turnstile secrets as encrypted bindings. The owner invitation was sent to the founder's account.

## Available workflows

- Four-step inquiry with server validation, Turnstile, rate limiting and submission IDs.
- Owner sign-in at /owner/ for lead status, portfolio media and consultation availability and decisions.
- Consultation requests at /contact/ once the owner adds available times.
- Client sign-in at /login/ for assigned project updates, proposals, invoice notes, revisions and support requests. Owners can create projects and track outreach.
- Payment checkout code supports deposits, balances, invoices, milestones and monthly maintenance subscriptions. Live mode is disabled until Stripe keys and a verified webhook are configured.
- Real case studies, media galleries, preview controls, service descriptions, pricing and shared branding.

## Verification and owner actions

- Local build and automated tests pass. Verify the production form with a real Turnstile challenge and confirm the inquiry appears in the owner inbox.
- Accept the Supabase owner invitation and set a password using the invitation email. Enable the configured redirect URL in Supabase Auth if needed.
- Add a verified email sender and Resend API key to Cloudflare as FROM_EMAIL and RESEND_API_KEY. Set NOTIFY_EMAIL to CustomerService@mintfluences.com. Email delivery is unverified until configured.
- Add Stripe sandbox secret and webhook signing secret to encrypted Cloudflare bindings and configure the webhook at /api/stripe-webhook. Test before enabling live payments. Live billing requires explicit configuration of STRIPE_LIVE_SECRET and STRIPE_LIVE_ENABLED.
- Private file upload and download code is available for assigned projects. Invoice document generation, proposal acceptance and subscription lifecycle management need further implementation and verification.
- Actual mobile screenshots were not supplied. Device previews frame desktop captures.
- Review policy copy against the enabled services before launch. No external marketing analytics were added.
