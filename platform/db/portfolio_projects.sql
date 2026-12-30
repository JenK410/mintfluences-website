create table if not exists public.portfolio_projects (
 slug text primary key check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug)<=80),
 name text not null check (length(name) between 1 and 120),
 project_type text not null,
 summary text not null,
 website_url text not null default '',
 requirements text not null default '',
 approach text not null default '',
 technology text not null default '',
 enabled boolean not null default false,
 sort_order integer not null default 0,
 created_at timestamptz not null default now()
);
alter table public.portfolio_projects enable row level security;
revoke all on public.portfolio_projects from anon,authenticated;
grant all on public.portfolio_projects to service_role;
alter table public.portfolio_media drop constraint if exists portfolio_media_project_check;
alter table public.featured_projects drop constraint if exists featured_projects_project_check;


