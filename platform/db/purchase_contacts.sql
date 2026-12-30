alter table public.purchase_orders add column if not exists contact_name text not null default '';
alter table public.purchase_orders add column if not exists phone text not null default '';
alter table public.consultations add column if not exists phone text not null default '';
alter table public.after_hours_requests add column if not exists phone text not null default '';
