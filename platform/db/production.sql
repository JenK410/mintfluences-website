create table if not exists public.request_limits (
 bucket text primary key, hits integer not null, expires_at timestamptz not null
);
alter table public.request_limits enable row level security;
revoke all on public.request_limits from anon,authenticated;
grant all on public.request_limits to service_role;
create or replace function public.consume_request_limit(p_bucket text,p_limit integer)
returns boolean language plpgsql security invoker set search_path=public as $$
declare n integer;
begin
 insert into request_limits(bucket,hits,expires_at) values(p_bucket,1,now()+interval '2 minutes')
 on conflict(bucket) do update set hits=case when request_limits.expires_at<now() then 1 else request_limits.hits+1 end,
 expires_at=case when request_limits.expires_at<now() then now()+interval '2 minutes' else request_limits.expires_at end
 returning hits into n;
 return n<=p_limit;
end $$;
revoke all on function public.consume_request_limit(text,integer) from public,anon,authenticated;
grant execute on function public.consume_request_limit(text,integer) to service_role;
alter table public.inquiries add column if not exists submission_id uuid;
create unique index if not exists inquiries_submission_id on public.inquiries(submission_id) where submission_id is not null;
