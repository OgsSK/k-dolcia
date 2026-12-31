-- Commission v2 : boutiques exonérées, facturation mensuelle, masquage pour impayé

alter table public.stores
  add column if not exists commission_exempt boolean not null default false,
  add column if not exists commission_exempt_since timestamptz,
  add column if not exists commission_exempt_note text,
  add column if not exists commission_suspended_at timestamptz,
  add column if not exists commission_suspended_mode text
    check (commission_suspended_mode in ('auto', 'manual'));

alter table public.seller_profiles
  add column if not exists commission_invoice_period text,
  add column if not exists commission_invoice_amount numeric,
  add column if not exists commission_due_at timestamptz,
  add column if not exists commission_pre_reminder_at timestamptz;

alter table public.commission_payments
  add column if not exists payer_name text,
  add column if not exists payer_phone text;

-- Visibilité publique : une boutique masquée pour impayé disparaît du catalogue
drop policy if exists stores_public_read on public.stores;
create policy stores_public_read on public.stores for select
  using (is_active and moderation_status = 'approved' and commission_suspended_at is null);

drop policy if exists products_public_read on public.products;
create policy products_public_read on public.products for select
  using (
    is_active and moderation_status = 'approved' and exists (
      select 1 from public.stores s
      where s.id = products.store_id and s.is_active
        and s.moderation_status = 'approved' and s.commission_suspended_at is null
    )
  );

drop policy if exists delivery_zones_public_read on public.delivery_zones;
create policy delivery_zones_public_read on public.delivery_zones for select
  using (
    is_active = true and store_id in (
      select id from public.stores
      where is_active = true and moderation_status = 'approved' and commission_suspended_at is null
    )
  );

-- Un client garde l'accès aux boutiques/produits de ses propres commandes
drop policy if exists stores_client_order_read on public.stores;
create policy stores_client_order_read on public.stores for select
  using (exists (
    select 1 from public.orders o where o.store_id = stores.id and o.client_id = auth.uid()
  ));

drop policy if exists products_client_order_read on public.products;
create policy products_client_order_read on public.products for select
  using (exists (
    select 1 from public.order_items oi join public.orders o on o.id = oi.order_id
    where oi.product_id = products.id and o.client_id = auth.uid()
  ));

-- Résumé commission d'un vendeur (montants figés par commande)
create or replace function public.commission_seller_summary(p_seller uuid, p_cutoff timestamptz)
returns table (
  billed_revenue numeric, billed_commission numeric, billed_refunded numeric,
  current_revenue numeric, current_commission numeric, current_refunded numeric,
  paid numeric, pending numeric, pending_count int
)
language sql stable security definer set search_path = public as $$
  with o as (
    select o.id, o.subtotal, o.commission_amount,
           coalesce(o.completed_at, o.delivered_at, o.updated_at) < p_cutoff as billed
    from orders o join stores s on s.id = o.store_id
    where s.seller_id = p_seller and o.status in ('delivered', 'completed')
  ), r as (
    select o.billed, sum(rf.commission_refunded) as amt
    from refunds rf join o on o.id = rf.order_id
    where rf.status = 'completed'
    group by o.billed
  )
  select
    coalesce((select sum(subtotal) from o where billed), 0),
    coalesce((select sum(commission_amount) from o where billed), 0),
    coalesce((select amt from r where billed), 0),
    coalesce((select sum(subtotal) from o where not billed), 0),
    coalesce((select sum(commission_amount) from o where not billed), 0),
    coalesce((select amt from r where not billed), 0),
    coalesce((select sum(amount) from commission_payments where seller_id = p_seller and status = 'confirmed'), 0),
    coalesce((select sum(amount) from commission_payments where seller_id = p_seller and status = 'pending'), 0),
    (select count(*)::int from commission_payments where seller_id = p_seller and status = 'pending');
$$;

revoke all on function public.commission_seller_summary(uuid, timestamptz) from public, anon, authenticated;
grant execute on function public.commission_seller_summary(uuid, timestamptz) to service_role;
