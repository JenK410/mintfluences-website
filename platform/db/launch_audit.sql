
-- Keep booking history while releasing cancelled, completed and expired holds.
alter table public.discovery_bookings drop constraint if exists discovery_bookings_tstzrange_excl;
alter table public.discovery_bookings add column if not exists hold_expires_at timestamptz;
alter table public.discovery_bookings add column if not exists archived_at timestamptz;
alter table public.discovery_bookings add column if not exists reminder_sent_at timestamptz;
alter table public.booking_policy add column if not exists reminder_minutes integer not null default 1440 check(reminder_minutes between 15 and 10080);
alter table public.development_payments add column if not exists expires_at timestamptz;
alter table public.development_payments add column if not exists refund_cents bigint not null default 0;
alter table public.development_payments add column if not exists dispute_status text;
alter table public.development_quotes add column if not exists quote_reference text;
alter table public.development_quotes add column if not exists agreement_version text;
alter table public.development_quotes add column if not exists withdrawn_at timestamptz;
create unique index if not exists development_quote_reference_unique on public.development_quotes(quote_reference) where quote_reference is not null;
create table if not exists public.development_quote_versions (
 id uuid primary key default gen_random_uuid(),quote_id uuid not null references public.development_quotes(id),
 snapshot jsonb not null,created_at timestamptz not null default now()
);
create table if not exists public.development_feature_catalog (
 id text primary key,category text not null,label text not null,unit_cents bigint not null default 0,
 active boolean not null default false,updated_at timestamptz not null default now()
);
create table if not exists public.development_referrals (
 id uuid primary key default gen_random_uuid(),email text not null unique,referrer text not null,
 approved boolean not null default false,discount_bps integer not null default 0 check(discount_bps between 0 and 10000),
 expires_at timestamptz,created_at timestamptz not null default now()
);
create table if not exists public.development_events (
 event_id text primary key,event_type text not null,created_at timestamptz not null default now()
);
alter table public.development_quote_versions enable row level security;
alter table public.development_feature_catalog enable row level security;
alter table public.development_referrals enable row level security;
alter table public.development_events enable row level security;
revoke all on public.development_quote_versions,public.development_feature_catalog,public.development_referrals,public.development_events from anon,authenticated;
grant all on public.development_quote_versions,public.development_feature_catalog,public.development_referrals,public.development_events to service_role;
alter table public.discovery_bookings add constraint discovery_active_time_excl
 exclude using gist (tstzrange(starts_at,blocked_until,'[)') with &&) where (status in ('Pending','Confirmed'));
-- Existing completed consultations remain available for quote qualification.
create or replace function public.release_expired_discovery_holds() returns integer
language plpgsql security invoker set search_path=public as $$
declare n integer;
begin
 update discovery_bookings set status='Expired' where status='Pending' and hold_expires_at is not null and hold_expires_at<=now();
 get diagnostics n=row_count;
 return n;
end $$;
revoke all on function public.release_expired_discovery_holds() from public,anon,authenticated;
grant execute on function public.release_expired_discovery_holds() to service_role;
