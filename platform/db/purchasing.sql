create table if not exists public.purchase_orders (
 id uuid primary key default gen_random_uuid(),
 access_token text not null unique default (replace(gen_random_uuid()::text,'-','')||replace(gen_random_uuid()::text,'-','')),
 request_key uuid unique,
 email text not null, business text not null, title text not null,
 scope text not null, total_cents bigint not null check(total_cents>=100),
 kind text not null check(kind in ('Package','Proposal','Balance','Invoice','Maintenance')),
 parent_id uuid references public.purchase_orders(id),
 project_id uuid references public.client_projects(id),
 status text not null default 'Draft' check(status in ('Draft','Accepted','Paid','Cancelled')),
 agreement_version text, accepted_at timestamptz, stripe_session_id text unique,
 checkout_url text, subscription_id text, onboarding_sent_at timestamptz,
 intake jsonb, created_at timestamptz not null default now()
);
alter table public.purchase_orders enable row level security;
revoke all on public.purchase_orders from anon,authenticated;
grant all on public.purchase_orders to service_role;
alter table public.client_projects alter column client_user_id drop not null;
alter table public.client_projects add column if not exists purchase_order_id uuid unique references public.purchase_orders(id);
create or replace function public.fulfill_purchase(p_id uuid,p_session text,p_amount bigint,p_subscription text)
returns boolean language plpgsql security invoker set search_path=public as $$
declare o purchase_orders; p uuid;
begin
 select * into o from purchase_orders where id=p_id for update;
 if not found or o.stripe_session_id is distinct from p_session or o.status not in ('Accepted','Paid') then return false; end if;
 if p_amount <> (case when o.kind in ('Package','Proposal') then (o.total_cents+1)/2 else o.total_cents end) then return false; end if;
 if o.status='Paid' then return true; end if;
 if o.kind in ('Package','Proposal') then
  insert into client_projects(title,summary,purchase_order_id) values(o.title,o.scope,o.id) returning id into p;
 else p:=o.project_id;
 end if;
 update purchase_orders set status='Paid',project_id=p,subscription_id=p_subscription where id=o.id;
 return true;
end $$;
revoke all on function public.fulfill_purchase(uuid,text,bigint,text) from public,anon,authenticated;
grant execute on function public.fulfill_purchase(uuid,text,bigint,text) to service_role;
