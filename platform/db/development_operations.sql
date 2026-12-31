create table if not exists public.development_quotes (
 id uuid primary key default gen_random_uuid(), token text unique not null default (replace(gen_random_uuid()::text,'-','')||replace(gen_random_uuid()::text,'-','')),
 inquiry_id uuid references public.inquiries(id), email text not null, client_name text not null, business text not null,
 package_id text not null, tier text not null, base_cents bigint not null, items jsonb not null default '[]', scope text not null, exclusions text not null default '',
 revisions integer not null default 2, completion_date date, expires_at timestamptz not null, schedule integer[] not null default '{50,50}', credit_cents integer not null default 0,
 total_cents bigint not null, status text not null default 'Draft', version integer not null default 1, agreement_text text, signed_name text, signed_at timestamptz,
 approved_at timestamptz, created_at timestamptz not null default now()
);
create table if not exists public.development_eligibility (
 email text primary key, referral boolean not null default false, loyalty boolean not null default false,
 strategy_credit boolean not null default false, updated_at timestamptz not null default now()
);
create table if not exists public.development_audit (
 id uuid primary key default gen_random_uuid(), action text not null, entity text not null, details jsonb not null default '{}', created_at timestamptz not null default now()
);
create table if not exists public.development_payments (
 id uuid primary key default gen_random_uuid(), quote_id uuid not null references public.development_quotes(id), installment integer not null,
 invoice_number text not null unique default ('MF-'||upper(substr(replace(gen_random_uuid()::text,'-',''),1,12))),
 amount_cents bigint not null, status text not null default 'Requested', stripe_session text unique, checkout_url text,
 email_status text not null default 'Pending', paid_at timestamptz, transaction_ref text, created_at timestamptz not null default now(),
 unique(quote_id,installment)
);
create table if not exists public.delivery_history (
 id uuid primary key default gen_random_uuid(), recipient text not null, subject text not null, status text not null, provider_id text, error text, created_at timestamptz not null default now()
);
create table if not exists public.booking_policy (
 id integer primary key check(id=1), timezone text not null default 'America/Chicago', buffer_minutes integer not null default 30 check(buffer_minutes>=30),
 cancellation_hours integer not null default 24
);
insert into public.booking_policy(id) values(1) on conflict do nothing;
create table if not exists public.discovery_bookings (
 id uuid primary key default gen_random_uuid(), token text not null unique default (replace(gen_random_uuid()::text,'-','')||replace(gen_random_uuid()::text,'-','')),
 inquiry_id uuid references public.inquiries(id), email text not null, name text not null, kind text not null check(kind in ('discovery','strategy')),
 starts_at timestamptz not null, ends_at timestamptz not null, blocked_until timestamptz not null,
 status text not null default 'Pending', stripe_session text unique, reminded_at timestamptz, created_at timestamptz not null default now(),
 exclude using gist (tstzrange(starts_at,blocked_until,'[)') with &&) where (status in ('Pending','Confirmed','Completed'))
);
alter table public.development_quotes enable row level security;
alter table public.development_eligibility enable row level security;
alter table public.development_audit enable row level security;
alter table public.development_payments enable row level security;
alter table public.delivery_history enable row level security;
alter table public.booking_policy enable row level security;
alter table public.discovery_bookings enable row level security;
revoke all on public.development_quotes,public.development_eligibility,public.development_audit,public.development_payments,public.delivery_history,public.booking_policy,public.discovery_bookings from anon,authenticated;
grant all on public.development_quotes,public.development_eligibility,public.development_audit,public.development_payments,public.delivery_history,public.booking_policy,public.discovery_bookings to service_role;
create or replace function public.launch_count() returns bigint language sql security invoker set search_path=public as $$
 select count(distinct q.email) from development_quotes q where q.tier='launch' and exists(select 1 from development_payments p where p.quote_id=q.id and p.installment=0 and p.status='Paid') and q.signed_at is not null;
$$;
revoke all on function public.launch_count() from public,anon,authenticated;
grant execute on function public.launch_count() to service_role;
create or replace function public.confirm_development_payment(p_id uuid,p_session text,p_amount bigint,p_ref text)
returns boolean language plpgsql security invoker set search_path=public as $$
declare p development_payments; q development_quotes;
begin
 select * into p from development_payments where id=p_id for update;
 if not found or p.stripe_session is distinct from p_session or p.amount_cents<>p_amount then return false; end if;
 select * into q from development_quotes where id=p.quote_id for update;
 if q.signed_at is null or q.approved_at is null then return false; end if;
 if p.status='Paid' then return true; end if;
 if q.tier='launch' and p.installment=0 then
  perform pg_advisory_xact_lock(7823901);
  if public.launch_count()>=5 then return false; end if;
 end if;
 update development_payments set status='Paid',paid_at=now(),transaction_ref=p_ref where id=p.id;
 return true;
end $$;
revoke all on function public.confirm_development_payment(uuid,text,bigint,text) from public,anon,authenticated;
grant execute on function public.confirm_development_payment(uuid,text,bigint,text) to service_role;

-- Reserve launch places while Stripe checkout is open.
alter table public.development_payments add column if not exists reserved_until timestamptz;
create or replace function public.reserve_development_launch(p_id uuid)
returns boolean language plpgsql security invoker set search_path=public as $$
declare p development_payments; q development_quotes; used bigint;
begin
 perform pg_advisory_xact_lock(7823901);
 select * into p from development_payments where id=p_id for update;
 if not found then return false; end if;
 select * into q from development_quotes where id=p.quote_id;
 if q.tier<>'launch' or p.installment<>0 then return true; end if;
 if p.reserved_until>now() then return true; end if;
 select count(distinct dq.email) into used from development_payments dp join development_quotes dq on dq.id=dp.quote_id
 where dq.tier='launch' and dp.installment=0 and (dp.status='Paid' or dp.reserved_until>now());
 if used>=5 then return false; end if;
 update development_payments set reserved_until=now()+interval '31 minutes' where id=p.id;
 return true;
end $$;
revoke all on function public.reserve_development_launch(uuid) from public,anon,authenticated;
grant execute on function public.reserve_development_launch(uuid) to service_role;

alter table public.discovery_bookings add column if not exists paid_at timestamptz;
alter table public.development_quotes add column if not exists project_id uuid references public.client_projects(id);
-- Create a project once the first verified payment is recorded.
create or replace function public.create_development_project()
returns trigger language plpgsql security invoker set search_path=public as $$
declare q development_quotes; new_id uuid;
begin
 if new.status='Paid' and new.installment=0 then
  select * into q from development_quotes where id=new.quote_id for update;
  if q.project_id is null then
   insert into client_projects(title,summary,status) values(q.business,q.scope,'Planning') returning id into new_id;
   update development_quotes set project_id=new_id where id=q.id;
  end if;
 end if;
 return new;
end $$;
create trigger development_project_on_payment after update of status on public.development_payments
 for each row when (new.status='Paid' and old.status is distinct from new.status)
 execute function public.create_development_project();
