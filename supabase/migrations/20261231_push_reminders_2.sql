alter table public.orders
  add column if not exists driver_reminder_count int not null default 0;
alter table public.carts
  add column if not exists reminder_sent_at timestamptz;

-- Toute modification du panier met à jour carts.updated_at (rappel panier oublié)
create or replace function public.kd_touch_cart() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update carts set updated_at = now() where id = coalesce(new.cart_id, old.cart_id);
  return null;
end $$;
drop trigger if exists trg_cart_items_touch on public.cart_items;
create trigger trg_cart_items_touch after insert or update or delete on public.cart_items
  for each row execute function public.kd_touch_cart();
