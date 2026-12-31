alter table public.portfolio_projects add column if not exists published boolean not null default true;
alter table public.portfolio_projects add column if not exists project_status text not null default 'In development';
