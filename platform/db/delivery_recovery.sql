alter table public.delivery_history add column if not exists message_body text;
alter table public.delivery_history add column if not exists idempotency_key text;
alter table public.delivery_history add column if not exists retry_of uuid references public.delivery_history(id);
