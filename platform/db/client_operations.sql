alter table public.client_projects add column if not exists development_quote_id uuid references public.development_quotes(id);
create unique index if not exists client_projects_development_quote_unique on public.client_projects(development_quote_id) where development_quote_id is not null;
alter table public.project_items add column if not exists review_status text;
create table if not exists public.development_changes (
 id uuid primary key default gen_random_uuid(),project_id uuid not null references public.client_projects(id),
 kind text not null check(kind in ('Revision','Defect','Change order','Onboarding')),
 description text not null,status text not null default 'Submitted',approved_cents bigint not null default 0 check(approved_cents>=0),
 created_at timestamptz not null default now()
);
create table if not exists public.development_maintenance (
 id uuid primary key default gen_random_uuid(),project_id uuid not null references public.client_projects(id),
 plan text not null,monthly_cents bigint not null,status text not null default 'Awaiting consent',
 stripe_subscription text unique,created_at timestamptz not null default now()
);
alter table public.development_changes enable row level security;
alter table public.development_maintenance enable row level security;
revoke all on public.development_changes,public.development_maintenance from anon,authenticated;
grant all on public.development_changes,public.development_maintenance to service_role;
