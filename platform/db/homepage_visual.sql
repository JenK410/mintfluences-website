create table if not exists public.homepage_visual (id integer primary key check(id=1), object_key text not null, alt text not null);
alter table public.homepage_visual enable row level security;
revoke all on public.homepage_visual from anon,authenticated;
grant all on public.homepage_visual to service_role;
