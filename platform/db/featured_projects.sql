create table if not exists public.featured_projects (
 project text primary key check(project in ('cr-candles','remnant-cutz','wallflower-garden')),
 enabled boolean not null default true,
 sort_order integer not null default 0
);
alter table public.featured_projects enable row level security;
revoke all on public.featured_projects from anon,authenticated;
grant all on public.featured_projects to service_role;
insert into public.featured_projects(project,sort_order) values ('cr-candles',0),('remnant-cutz',1),('wallflower-garden',2) on conflict do nothing;
