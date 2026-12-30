-- Run in the production Supabase SQL editor before enabling media management.
create table if not exists public.portfolio_media (
 id uuid primary key default gen_random_uuid(),
 project text not null check (project in ('cr-candles','remnant-cutz','wallflower-garden')),
 object_key text not null unique,
 media_type text not null check (media_type in ('image','video')),
 caption text not null default '',
 sort_order integer not null default 0,
 published boolean not null default false,
 created_at timestamptz not null default now()
);
alter table public.portfolio_media enable row level security;
revoke all on public.portfolio_media from anon, authenticated;
grant all on public.portfolio_media to service_role;
insert into storage.buckets (id,name,public) values ('portfolio-media','portfolio-media',false)
on conflict (id) do nothing;
