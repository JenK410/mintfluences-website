create or replace function public.owner_reserve_project(p_order uuid,p_start timestamptz,p_end timestamptz)
returns boolean language plpgsql security invoker set search_path=public as $$
begin
 perform pg_advisory_xact_lock(81020401);
 if p_start<now() or p_end<=p_start or p_end>now()+interval '1 year' then return false; end if;
 if not exists(select 1 from purchase_orders where id=p_order and status='Paid' and kind in ('Package','Proposal')) then return false; end if;
 if exists(select 1 from project_bookings where order_id<>p_order and starts_at<p_end and ends_at>p_start) then return false; end if;
 insert into project_bookings(order_id,starts_at,ends_at) values(p_order,p_start,p_end)
 on conflict(order_id) do update set starts_at=excluded.starts_at,ends_at=excluded.ends_at;
 return true;
end $$;
revoke all on function public.owner_reserve_project(uuid,timestamptz,timestamptz) from public,anon,authenticated;
grant execute on function public.owner_reserve_project(uuid,timestamptz,timestamptz) to service_role;
