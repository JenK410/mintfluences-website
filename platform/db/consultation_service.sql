alter table public.consultations add column if not exists service text;
alter table public.after_hours_requests add column if not exists service text;
