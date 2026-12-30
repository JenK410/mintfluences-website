alter table public.payment_requests add column if not exists kind text not null default 'Deposit'
 check(kind in ('Deposit','Balance','Invoice','Milestone','Maintenance'));
