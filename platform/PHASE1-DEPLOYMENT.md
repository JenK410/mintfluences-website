# Phase 1 deployment

## Status

Local implementation. The live GitHub Pages site and domain remain unchanged. This build requires Cloudflare Pages Functions; GitHub Pages cannot execute the API. No dedicated Mintfluences Supabase project was found. Client portal and full owner finance/project management are Phase 2/3 work.

## Build

Run `npm run build` with Node 22 or later. Deploy the `dist` directory to Cloudflare Pages with the repository root `functions/` directory. Set build command to `npm run build`, output to `dist`. Preview on the Pages subdomain first. Keep the existing domain and DNS until verification and owner approval for the hosting change.

## Configure

1. Create a dedicated Supabase project. Apply `db/001_phase1.sql` once in its SQL editor. Create an owner Auth user and set OWNER_USER_ID to its UUID. Keep public signups disabled. RLS denies browser access to inquiry and payment tables.
2. Configure the Pages environment bindings listed in `.dev.vars.example`. Put secrets in encrypted bindings, never in source control. SUPABASE_ANON_KEY is the legacy anon key; SUPABASE_SERVICE_KEY is the server-only service role key. Configure a Turnstile widget for the preview and final hostname.
3. Configure Cloudflare rate limit bindings INQUIRY_RATE_LIMIT and LOGIN_RATE_LIMIT (Workers rate limiting bindings); use conservative limits such as 5/minute for inquiries and 10/minute for login. Functions fail closed without these bindings.
4. Verify a sending domain in Resend and set FROM_EMAIL and NOTIFY_EMAIL. Without these settings inquiries are stored but no notification or confirmation is sent. Monitor logs for delivery failures and configure a retry queue before relying on notifications.
5. Use a Stripe sandbox key only. Configure a test webhook to /api/stripe-webhook for checkout.session.completed and checkout.session.async_payment_succeeded, and set its signing secret. Owner creates a deposit checkout from a lead using the approved quote. Live keys are rejected. Payments are not live or verified until sandbox configuration and end-to-end validation.
6. Verify form submission, email delivery, owner sign-in, lead status updates, cross-account denial, rate limits, Turnstile and signed webhook retries. Review privacy and terms with the owner before launch. Configure Search Console and privacy-conscious analytics separately.

## Limitations and remaining work

Portfolio examples are explicitly illustrative. Confirm ownership and publication permission for FlowHF, FlowStateTime, PlantsWallflowerGarden and CRCandle before adding screenshots or claims. Real project previews, detailed original industry content, notification retry delivery, client accounts and project workspaces, contract acceptance, financial reporting, recurring billing and full CRM history remain to be completed. No live integrations were configured or tested against external accounts.

## Files

The build script generates public pages and sitemap; agency.css and browser scripts provide presentation and interactions. functions/api contains server endpoints; db contains the initial restricted schema. The original static site remains in the repository root as a reference and fallback.

## Verification

`npm run build` succeeded. `npm test` passed three local checks: unconfigured endpoints fail closed, expected routes and RLS migration exist, and private endpoints reject missing credentials. These checks do not establish production security or cross-client isolation. Browser layout, live notifications, database policies, authenticated sessions, Stripe sandbox checkout and webhook delivery still require integration testing after configuration.

## Launch blockers

The generated site is a Phase 1 implementation draft, not a verified production release. Configure rate limit bindings and a dedicated database before enabling the inquiry endpoint. Review the legal copy and expand the security and integration tests. The owner dashboard currently supports lead listing, status changes and test deposit creation only; it does not include full CRM notes, project management or financial reporting. No live charges are supported. Real portfolio projects require permission and verified details. The public project preview is an explicitly labeled demonstration.
