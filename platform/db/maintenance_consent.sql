alter table public.development_maintenance add column if not exists consent_at timestamptz;
alter table public.development_maintenance add column if not exists consent_name text;
alter table public.development_maintenance add column if not exists stripe_session text unique;
alter table public.development_maintenance add column if not exists renewal_at timestamptz;
