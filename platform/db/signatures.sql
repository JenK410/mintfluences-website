alter table public.purchase_orders add column if not exists signer_name text;
alter table public.purchase_orders add column if not exists signed_agreement text;
