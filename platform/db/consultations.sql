create table if not exists public.consultation_slots (
 id uuid primary key default gen_random_uuid(),
 starts_at timestamptz not null unique,
 ends_at timestamptz not null check (ends_at > starts_at),
 enabled boolean not null default true
);
create table if not exists public.consultations (
 id uuid primary key default gen_random_uuid(),
 slot_id uuid not null references public.consultation_slots(id),
 name text not null, email text not null,
 status text not null default 'Pending' check(status in ('Pending','Confirmed','Declined','Cancelled')),
 created_at timestamptz not null default now()
);
-- One active request per slot, including concurrent requests.
create unique index if not exists consultation_active_slot on public.consultations(slot_id)
 where status in ('Pending','Confirmed');
alter table public.consultation_slots enable row level security;
alter table public.consultations enable row level security;
revoke all on public.consultation_slots,public.consultations from anon,authenticated;
grant all on public.consultation_slots,public.consultations to service_role;
-- Prevent overlapping availability windows even when they have different IDs.
create extension if not exists btree_gist with schema extensions;
alter table public.consultation_slots add constraint consultation_slots_no_overlap
 exclude using gist (tstzrange(starts_at,ends_at,'[)') with &&) where (enabled);
