// src/app/(protected)/(customer)/commande/page.tsx

import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { io } from 'next/cache'
import Link from 'next/link'
import { AlertCircle } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { CheckoutForm } from '@/components/checkout/checkout-form'

export const metadata: Metadata = { title: 'Finaliser ma commande' }
export const instant = false

export default async function CheckoutPage() {
  await io()

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/connexion')

  const { data: cart } = await supabase
    .from('carts')
    .select(
      `
      id, store_id,
      stores (
        id, seller_id, name, slug,
        is_active, is_open, moderation_status,
        accepts_pickup, accepts_delivery,
        accepts_cash_on_delivery, accepts_online_payment,
        mobile_money_number,
        mobile_money_provider, mobile_money_provider_label
      )
    `
    )
    .eq('user_id', user.id)
    .maybeSingle()

  if (!cart || !cart.stores) redirect('/panier')

  const store: any = cart.stores

  const { data: sellerProfile } = await supabase
    .from('seller_profiles')
    .select('id')
    .eq('user_id', user.id)
    .maybeSingle()

  if (sellerProfile && sellerProfile.id === store.seller_id) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12">
        <div className="rounded-xl border border-warning-200 bg-warning-50 p-6 text-center space-y-3">
          <AlertCircle className="h-8 w-8 text-warning-600 mx-auto" />
          <h1 className="font-serif text-xl font-semibold text-ink-900">
            Vous ne pouvez pas commander dans votre propre boutique
          </h1>
          <p className="text-sm text-ink-600">
            Pour tester le parcours client, utilisez un autre compte ou
            demandez à un proche de passer commande.
          </p>
          <Link
            href={`/boutiques/${store.slug}`}
            className="inline-block text-sm font-medium text-berry-600 hover:underline"
          >
            ← Retour à la boutique
          </Link>
        </div>
      </div>
    )
  }

  if (!store.is_active || store.moderation_status !== 'approved') {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12">
        <div className="rounded-xl border border-warning-200 bg-warning-50 p-6 text-center space-y-3">
          <AlertCircle className="h-8 w-8 text-warning-600 mx-auto" />
          <h1 className="font-serif text-xl font-semibold text-ink-900">
            Cette boutique n&apos;est pas disponible
          </h1>
          <p className="text-sm text-ink-600">
            Elle n&apos;est pas encore ouverte à la commande.
          </p>
          <Link
            href="/panier"
            className="inline-block text-sm font-medium text-berry-600 hover:underline"
          >
            ← Retour au panier
          </Link>
        </div>
      </div>
    )
  }

  if (!store.is_open) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12">
        <div className="rounded-xl border border-warning-200 bg-warning-50 p-6 text-center space-y-3">
          <AlertCircle className="h-8 w-8 text-warning-600 mx-auto" />
          <h1 className="font-serif text-xl font-semibold text-ink-900">
            Cette boutique est actuellement fermée
          </h1>
          <p className="text-sm text-ink-600">
            Elle ne prend pas de commandes pour le moment. Vous pouvez
            réessayer plus tard ou retirer les articles de votre panier.
          </p>
          <div className="flex items-center justify-center gap-3 pt-2">
            <Link
              href={`/boutiques/${store.slug}`}
              className="inline-block text-sm font-medium text-berry-600 hover:underline"
            >
              ← Retour à la boutique
            </Link>
            <Link
              href="/panier"
              className="inline-block text-sm font-medium text-ink-500 hover:underline"
            >
              Voir mon panier
            </Link>
          </div>
        </div>
      </div>
    )
  }

  // ✅ Sélection enrichie : on lit unit_price + selected_options
  const { data: items } = await supabase
    .from('cart_items')
    .select(
      `
      id, quantity, notes, unit_price, selected_options,
      products ( id, slug, name, base_price, availability,
        product_images ( url, is_primary, display_order )
      )
    `
    )
    .eq('cart_id', cart.id)
    .order('id')

  const validItems: {
    id: string
    name: string
    quantity: number
    unit_price: number
    image_url: string | null
    notes: string | null
    selected_options: any[] | null
  }[] = []

  let subtotal = 0

  for (const item of items ?? []) {
    const p: any = item.products
    if (!p) continue
    if (
      p.availability === 'unavailable' ||
      p.availability === 'sold_out'
    ) {
      redirect('/panier')
    }
    const imgs = p.product_images ?? []
    const primary =
      imgs.find((i: any) => i.is_primary)?.url ??
      [...imgs].sort(
        (a: any, b: any) => a.display_order - b.display_order
      )[0]?.url ??
      null

    // ✅ Utiliser le prix déjà optionné stocké dans cart_items
    const unitPrice = Number(item.unit_price ?? p.base_price)

    validItems.push({
      id: item.id,
      name: p.name,
      quantity: item.quantity,
      unit_price: unitPrice,
      selected_options: item.selected_options ?? null,
      image_url: primary,
      notes: item.notes,
    })
    subtotal += unitPrice * item.quantity
  }

  if (validItems.length === 0) {
    redirect('/panier')
  }

  const { data: addresses } = await supabase
    .from('addresses')
    .select('id, label, city, district, street, landmark, phone')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })

  let zones: any[] = []
  if (store.accepts_delivery) {
    const { data: zonesData, error: zonesError } = await supabase
      .from('delivery_zones')
      .select('id, name, city, fee, min_order_amount, estimated_minutes')
      .eq('store_id', cart.store_id)
      .eq('is_active', true)
      .order('created_at', { ascending: false })

    if (zonesError) {
      console.error('[checkout] zones select failed:', zonesError)
    }
    zones = zonesData ?? []
  }

  const hasPaymentMethod =
    store.accepts_cash_on_delivery || store.accepts_online_payment

  if (!hasPaymentMethod) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12">
        <div className="rounded-xl border border-warning-200 bg-warning-50 p-6 text-center space-y-3">
          <AlertCircle className="h-8 w-8 text-warning-600 mx-auto" />
          <h1 className="font-serif text-xl font-semibold text-ink-900">
            Cette boutique n&apos;a pas encore configuré ses modes de paiement
          </h1>
          <p className="text-sm text-ink-600">
            Vous ne pouvez pas passer commande pour le moment. Contactez
            directement la boutique ou revenez plus tard.
          </p>
          <Link
            href={`/boutiques/${store.slug}`}
            className="inline-block text-sm font-medium text-berry-600 hover:underline"
          >
            ← Retour à la boutique
          </Link>
        </div>
      </div>
    )
  }

  return (
    <CheckoutForm
      storeId={cart.store_id}
      store={{
        name: store.name,
        slug: store.slug,
        accepts_pickup: store.accepts_pickup,
        accepts_delivery: store.accepts_delivery,
        accepts_cash_on_delivery: store.accepts_cash_on_delivery,
        accepts_online_payment: store.accepts_online_payment,
        mobile_money_number: store.mobile_money_number,
        mobile_money_provider: store.mobile_money_provider ?? null,
        mobile_money_provider_label: store.mobile_money_provider_label ?? null,
      }}
      items={validItems}
      subtotal={subtotal}
      addresses={addresses ?? []}
      zones={zones}
    />
  )
}