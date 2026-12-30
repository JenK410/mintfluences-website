alter table public.purchase_orders add column if not exists communication text not null default 'Updates' check(communication in ('Consultation','Updates'));
