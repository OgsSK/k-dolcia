-- Relances commandes non acceptées + préférences de notifications push
create extension if not exists pg_cron;
create extension if not exists pg_net;

alter table public.orders
  add column if not exists seller_reminder_count int not null default 0,
  add column if not exists seller_reminded_at timestamptz;

create table if not exists public.notification_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  push_orders boolean not null default true,
  push_delivery boolean not null default true,
  push_payments boolean not null default true,
  push_reminders boolean not null default true,
  push_promos boolean not null default true,
  updated_at timestamptz not null default now()
);
alter table public.notification_preferences enable row level security;
revoke all on public.notification_preferences from anon, authenticated;

-- Jeton secret pour l'appel planifié (généré une fois)
insert into public.app_secrets (key, value)
values ('cron_token', to_jsonb(encode(gen_random_bytes(32), 'hex')))
on conflict (key) do nothing;

-- Toutes les 5 minutes : relances des commandes en attente (production + aperçu)
create or replace function public.kd_call_order_reminders() returns void
language plpgsql security definer set search_path = public as $$
declare tok text := (select value #>> '{}' from app_secrets where key = 'cron_token');
begin
  perform net.http_post(
    url := u, headers := jsonb_build_object('Authorization', 'Bearer ' || tok, 'Content-Type', 'application/json'),
    body := '{}'::jsonb, timeout_milliseconds := 10000)
  from unnest(array[
    'https://kdolcia.actoos.com/api/cron/order-reminders',
    'https://829fe79c-3b68-4377-b3c5-7f6535c5c935.preview.emergentagent.com/api/cron/order-reminders'
  ]) as u;
end $$;
revoke all on function public.kd_call_order_reminders() from public, anon, authenticated;

select cron.unschedule('kd-order-reminders') where exists (select 1 from cron.job where jobname = 'kd-order-reminders');
select cron.schedule('kd-order-reminders', '*/5 * * * *', 'select public.kd_call_order_reminders()');
