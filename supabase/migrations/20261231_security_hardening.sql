-- Security hardening: lock privileged columns, server-only order creation, hidden delivery OTP, storage limits

create or replace function public.is_privileged_caller() returns boolean
language sql stable as $$
  select coalesce(auth.role(), '') = 'service_role'
      or current_user in ('postgres', 'supabase_admin', 'service_role')
      or public.is_admin();
$$;

create or replace function public.guard_protected_columns() returns trigger
language plpgsql as $$
declare
  c text;
  n jsonb := to_jsonb(new);
  o jsonb := to_jsonb(old);
begin
  if public.is_privileged_caller() then return new; end if;
  foreach c in array tg_argv loop
    if (n -> c) is distinct from (o -> c) then
      raise exception 'Modification non autorisée (%)', c using errcode = '42501';
    end if;
  end loop;
  return new;
end $$;

-- user_profiles
drop trigger if exists trg_guard_user_profiles on public.user_profiles;
create trigger trg_guard_user_profiles before update on public.user_profiles
for each row execute function public.guard_protected_columns(
  'role', 'is_active', 'suspended_at', 'suspended_by', 'suspension_reason',
  'deleted_at', 'deletion_reason', 'phone_verified');

create or replace function public.guard_user_profiles_insert() returns trigger
language plpgsql as $$
begin
  if public.is_privileged_caller() then return new; end if;
  new.role := 'client';
  new.is_active := true;
  new.suspended_at := null; new.suspended_by := null; new.suspension_reason := null;
  new.deleted_at := null; new.deletion_reason := null;
  return new;
end $$;
drop trigger if exists trg_guard_user_profiles_ins on public.user_profiles;
create trigger trg_guard_user_profiles_ins before insert on public.user_profiles
for each row execute function public.guard_user_profiles_insert();

-- seller_profiles
drop trigger if exists trg_guard_seller_profiles on public.seller_profiles;
create trigger trg_guard_seller_profiles before update on public.seller_profiles
for each row execute function public.guard_protected_columns(
  'user_id', 'status', 'approved_at', 'approved_by', 'rejected_reason', 'verification_notes',
  'suspension_reason', 'suspended_at', 'suspended_by',
  'commission_cycle_started_at', 'commission_invoice_sent_at', 'commission_overdue_since',
  'commission_last_reminder_at', 'commission_invoice_period', 'commission_invoice_amount',
  'commission_due_at', 'commission_pre_reminder_at');

create or replace function public.guard_seller_profiles_insert() returns trigger
language plpgsql as $$
begin
  if public.is_privileged_caller() then return new; end if;
  if new.status not in ('draft', 'submitted') then new.status := 'submitted'; end if;
  new.approved_at := null; new.approved_by := null;
  new.suspended_at := null; new.suspended_by := null; new.suspension_reason := null;
  return new;
end $$;
drop trigger if exists trg_guard_seller_profiles_ins on public.seller_profiles;
create trigger trg_guard_seller_profiles_ins before insert on public.seller_profiles
for each row execute function public.guard_seller_profiles_insert();

-- stores
drop trigger if exists trg_guard_stores on public.stores;
create trigger trg_guard_stores before update on public.stores
for each row execute function public.guard_protected_columns(
  'seller_id', 'moderation_status', 'commission_exempt', 'commission_exempt_since',
  'commission_exempt_note', 'commission_suspended_at', 'commission_suspended_mode',
  'commission_rate', 'average_rating', 'total_reviews');

create or replace function public.guard_stores_insert() returns trigger
language plpgsql as $$
begin
  if public.is_privileged_caller() then return new; end if;
  new.moderation_status := 'pending';
  new.commission_exempt := false;
  new.commission_exempt_since := null; new.commission_exempt_note := null;
  new.commission_suspended_at := null; new.commission_suspended_mode := null;
  new.commission_rate := null;
  new.average_rating := 0; new.total_reviews := 0;
  return new;
end $$;
drop trigger if exists trg_guard_stores_ins on public.stores;
create trigger trg_guard_stores_ins before insert on public.stores
for each row execute function public.guard_stores_insert();

-- orders: financial / payment / OTP columns are server-only
drop trigger if exists trg_guard_orders on public.orders;
create trigger trg_guard_orders before update on public.orders
for each row execute function public.guard_protected_columns(
  'order_number', 'client_id', 'store_id', 'subtotal', 'delivery_fee', 'service_fee',
  'discount_amount', 'total', 'currency', 'commission_rate', 'commission_amount',
  'seller_net_amount', 'payment_status', 'payment_validated_by', 'payment_validated_at',
  'payment_reference', 'promotion_id', 'promotion_code', 'promotion_name',
  'delivery_otp', 'delivery_otp_generated_at', 'delivery_otp_attempts',
  'delivery_otp_locked_until', 'delivered_by', 'delivered_via');

-- orders and their items are now created server-side only
drop policy if exists orders_client_insert on public.orders;
drop policy if exists order_items_owner_insert on public.order_items;

-- delivery OTP never readable through the public API
revoke select on public.orders from anon, authenticated;
do $$
declare cols text;
begin
  select string_agg(quote_ident(column_name), ', ') into cols
  from information_schema.columns
  where table_schema = 'public' and table_name = 'orders' and column_name <> 'delivery_otp';
  execute format('grant select (%s) on public.orders to anon, authenticated', cols);
end $$;

-- reviews: a seller may only write the reply
create or replace function public.guard_reviews_update() returns trigger
language plpgsql as $$
begin
  if public.is_privileged_caller() then return new; end if;
  if auth.uid() = old.client_id then
    if new.client_id is distinct from old.client_id or new.order_id is distinct from old.order_id
       or new.store_id is distinct from old.store_id or new.product_id is distinct from old.product_id
       or new.is_verified is distinct from old.is_verified or new.moderation_status is distinct from old.moderation_status
       or new.flagged_count is distinct from old.flagged_count or new.seller_reply is distinct from old.seller_reply
       or new.seller_replied_at is distinct from old.seller_replied_at then
      raise exception 'Modification non autorisée' using errcode = '42501';
    end if;
    return new;
  end if;
  if (to_jsonb(new) - 'seller_reply' - 'seller_replied_at' - 'updated_at')
     is distinct from (to_jsonb(old) - 'seller_reply' - 'seller_replied_at' - 'updated_at') then
    raise exception 'Modification non autorisée' using errcode = '42501';
  end if;
  return new;
end $$;
drop trigger if exists trg_guard_reviews on public.reviews;
create trigger trg_guard_reviews before update on public.reviews
for each row execute function public.guard_reviews_update();

-- storage: size and type limits, no public listing of payment proofs
update storage.buckets set file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg','image/png','image/webp','image/gif','image/heic','image/heif']
where id in ('product_images', 'product-images', 'store-assets', 'payment-proofs');
drop policy if exists "Public read payment-proofs" on storage.objects;

-- server-side rate limiting for auth forms (shared across serverless instances)
create table if not exists public.rate_limits (
  key text primary key,
  window_start timestamptz not null default now(),
  hits integer not null default 0
);
alter table public.rate_limits enable row level security;
revoke all on public.rate_limits from anon, authenticated;

create or replace function public.hit_rate_limit(p_key text, p_max integer, p_window_seconds integer)
returns boolean language plpgsql security definer set search_path = public as $$
declare h integer;
begin
  insert into public.rate_limits as r (key, window_start, hits) values (p_key, now(), 1)
  on conflict (key) do update set
    hits = case when r.window_start < now() - make_interval(secs => p_window_seconds) then 1 else r.hits + 1 end,
    window_start = case when r.window_start < now() - make_interval(secs => p_window_seconds) then now() else r.window_start end
  returning hits into h;
  return h <= p_max;
end $$;
revoke execute on function public.hit_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.hit_rate_limit(text, integer, integer) to service_role;

-- scheduled jobs: production only (preview no longer receives the production token)
create or replace function public.kd_call_order_reminders() returns void language plpgsql security definer set search_path = public as $$
declare tok text := (select value #>> '{}' from app_secrets where key = 'cron_token');
begin
  perform net.http_post(
    url := 'https://kdolcia.actoos.com/api/cron/order-reminders',
    headers := jsonb_build_object('Authorization', 'Bearer ' || tok, 'Content-Type', 'application/json'),
    body := '{}'::jsonb, timeout_milliseconds := 10000);
end $$;

create or replace function public.kd_call_payment_reminders() returns void language plpgsql security definer set search_path = public as $$
declare tok text := (select value #>> '{}' from app_secrets where key = 'cron_token');
begin
  perform net.http_get(
    url := 'https://kdolcia.actoos.com/api/cron/payment-reminders',
    headers := jsonb_build_object('Authorization', 'Bearer ' || tok),
    timeout_milliseconds := 60000);
end $$;
revoke execute on function public.kd_call_order_reminders() from public, anon, authenticated;
revoke execute on function public.kd_call_payment_reminders() from public, anon, authenticated;
select cron.unschedule('kd-payment-reminders') where exists (select 1 from cron.job where jobname = 'kd-payment-reminders');
select cron.schedule('kd-payment-reminders', '0 9 * * *', 'select public.kd_call_payment_reminders()');

-- privileged functions: server (service_role) only
revoke execute on function public.admin_delete_user_identities(uuid) from public, anon, authenticated;
revoke execute on function public.increment_promotion_uses(uuid) from public, anon, authenticated;
grant execute on function public.admin_delete_user_identities(uuid) to service_role;
grant execute on function public.increment_promotion_uses(uuid) to service_role;

-- site address used by scheduled reminders, editable in one place
insert into public.app_secrets (key, value) values ('app_base_url', to_jsonb('https://kdolcia.actoos.com'::text))
on conflict (key) do nothing;

create or replace function public.kd_call_order_reminders() returns void language plpgsql security definer set search_path = public as $$
declare
  tok text := (select value #>> '{}' from app_secrets where key = 'cron_token');
  base text := rtrim((select value #>> '{}' from app_secrets where key = 'app_base_url'), '/');
begin
  perform net.http_post(
    url := base || '/api/cron/order-reminders',
    headers := jsonb_build_object('Authorization', 'Bearer ' || tok, 'Content-Type', 'application/json'),
    body := '{}'::jsonb, timeout_milliseconds := 10000);
end $$;

create or replace function public.kd_call_payment_reminders() returns void language plpgsql security definer set search_path = public as $$
declare
  tok text := (select value #>> '{}' from app_secrets where key = 'cron_token');
  base text := rtrim((select value #>> '{}' from app_secrets where key = 'app_base_url'), '/');
begin
  perform net.http_get(
    url := base || '/api/cron/payment-reminders',
    headers := jsonb_build_object('Authorization', 'Bearer ' || tok),
    timeout_milliseconds := 60000);
end $$;
revoke execute on function public.kd_call_order_reminders() from public, anon, authenticated;
revoke execute on function public.kd_call_payment_reminders() from public, anon, authenticated;
