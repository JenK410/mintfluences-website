create unique index if not exists one_maintenance_per_project on public.purchase_orders(parent_id) where kind='Maintenance' and status<>'Cancelled';
create unique index if not exists one_balance_per_project on public.purchase_orders(parent_id) where kind='Balance' and status<>'Cancelled';
