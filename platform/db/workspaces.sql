create table if not exists public.client_projects (
 id uuid primary key default gen_random_uuid(),
 client_user_id uuid not null references auth.users(id),
 title text not null, summary text not null default '',
 status text not null default 'Planning',
 created_at timestamptz not null default now()
);
create table if not exists public.project_items (
 id uuid primary key default gen_random_uuid(),
 project_id uuid not null references public.client_projects(id),
 kind text not null check (kind in ('Update','Proposal','Invoice','Revision','Support','File')),
 body text not null, object_key text,
 created_at timestamptz not null default now()
);
create table if not exists public.outreach (
 id uuid primary key default gen_random_uuid(), business text not null,
 contact text not null default '', notes text not null default '',
 status text not null default 'Planned', created_at timestamptz not null default now()
);
alter table public.client_projects enable row level security;
alter table public.project_items enable row level security;
alter table public.outreach enable row level security;
revoke all on public.client_projects,public.project_items,public.outreach from anon,authenticated;
grant all on public.client_projects,public.project_items,public.outreach to service_role;
insert into storage.buckets(id,name,public) values('client-files','client-files',false) on conflict(id) do nothing;
