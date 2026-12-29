import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { io } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { CheckoutForm } from '@/components/checkout/checkout-form'

export const metadata: Metadata = { title: 'Passer commande' }
export const instant = false

export default async function CheckoutPage() {
  await io()

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/connexion')

  const { data: cart } = await supabase
    .from('carts')
    .select(
      'id, store_id, stores(id, name, slug, accepts_pickup, accepts_delivery)'
    )
    .eq('user_id', user.id)
    .maybeSingle()

  if (!cart || !cart.stores) redirect('/panier')

  const store: any = cart.stores

  const { data: items } = await supabase
    .from('cart_items')
    .select(
      'id, quantity, unit_price, products(id, name, base_price, availability)'
    )
    .eq('cart_id', cart.id)

  if (!items || items.length === 0) redirect('/panier')

  let subtotal = 0
  const lineItems: any[] = []
  for (const item of items) {
    const p: any = item.products
    if (!p) continue
    subtotal += p.base_price * item.quantity
    lineItems.push({
      name: p.name,
      quantity: item.quantity,
      unit_price: p.base_price,
      line_total: p.base_price * item.quantity,
    })
  }

  const { data: addresses } = await supabase
    .from('addresses')
    .select('*')
    .eq('user_id', user.id)
    .order('is_default', { ascending: false })

  const { data: zones } = await supabase
    .from('delivery_zones')
    .select('id, name, fee, min_order_amount, is_active')
    .eq('store_id', cart.store_id)
    .eq('is_active', true)

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="text-2xl font-bold text-chocolate-900 mb-6">
        Finaliser la commande
      </h1>
      <CheckoutForm
        store={{
          name: store.name,
          acceptsPickup: store.accepts_pickup,
          acceptsDelivery: store.accepts_delivery,
        }}
        items={lineItems}
        subtotal={subtotal}
        addresses={addresses ?? []}
        zones={zones ?? []}
      />
    </div>
  )
}