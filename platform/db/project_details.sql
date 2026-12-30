alter table public.purchase_orders add column if not exists project_details jsonb not null default '{}'::jsonb;
alter table public.purchase_orders add column if not exists owner_notes text not null default '';
alter table public.purchase_orders add column if not exists due_at timestamptz;
