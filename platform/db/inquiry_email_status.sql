alter table public.inquiries add column if not exists notification_status text not null default 'Unknown';
alter table public.inquiries add column if not exists notification_checked_at timestamptz;
