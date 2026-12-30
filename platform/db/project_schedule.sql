create table if not exists public.project_bookings (
 id uuid primary key default gen_random_uuid(),
 order_id uuid not null unique references public.purchase_orders(id),
 starts_at timestamptz not null, ends_at timestamptz not null,
 created_at timestamptz not null default now(),
 check(ends_at>starts_at)
);
alter table public.project_bookings enable row level security;
revoke all on public.project_bookings from anon,authenticated;
grant all on public.project_bookings to service_role;
create or replace function public.reserve_project_window(p_order uuid,p_start timestamptz)
returns boolean language plpgsql security invoker set search_path=public as $$
declare finish timestamptz:=p_start+interval '48 hours';
 local_start timestamp:=p_start at time zone 'America/Chicago';
begin
 perform pg_advisory_xact_lock(81020401);
 if not exists(select 1 from purchase_orders where id=p_order and status='Paid' and kind in ('Package','Proposal')) then return false; end if;
 if exists(select 1 from project_bookings where order_id=p_order) then return false; end if;
 if p_start<now()+interval '24 hours' or p_start>now()+interval '90 days'
 or extract(isodow from local_start) not between 1 and 4
 or local_start::time<>time '10:00' then return false; end if;
 if exists(select 1 from project_bookings where starts_at<finish and ends_at>p_start) then return false; end if;
 insert into project_bookings(order_id,starts_at,ends_at) values(p_order,p_start,finish);
 return true;
end $$;
revoke all on function public.reserve_project_window(uuid,timestamptz) from public,anon,authenticated;
grant execute on function public.reserve_project_window(uuid,timestamptz) to service_role;
