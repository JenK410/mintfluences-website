-- Apply only to a dedicated Mintfluences Supabase project.
create table public.inquiries (
 id uuid primary key default gen_random_uuid(),
 created_at timestamptz not null default now(),
 name text not null, business text not null, email text not null,
 phone text, industry text not null, website text, projects text[] not null,
 budget text not null, launch text, features text not null, objectives text not null,
 details text, source text, consent boolean not null,
 status text not null default 'New' check (status in ('New','Contacted','Qualified','Consultation scheduled','Proposal sent','Negotiation','Won','Lost','Follow-up required'))
);
alter table public.inquiries enable row level security;
revoke all on public.inquiries from anon, authenticated;
grant select, insert, update on public.inquiries to service_role;
create index inquiries_created_at_idx on public.inquiries(created_at desc);
-- No client policies: only the authenticated server functions may access inquiries.
create table public.payment_requests (
 id uuid primary key, lead_id uuid not null references public.inquiries(id),
 created_at timestamptz not null default now(), quote_cents bigint not null,
 amount_cents bigint not null check (amount_cents > 0),
 status text not null default 'Pending' check (status in ('Pending','Paid')),
 stripe_session_id text unique
);
alter table public.payment_requests enable row level security;
revoke all on public.payment_requests from anon, authenticated;
grant select, insert, update on public.payment_requests to service_role;
