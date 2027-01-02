// src/app/(protected)/(customer)/panier/page.tsx

import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { io } from 'next/cache'
import { ShoppingBag, Zap } from 'lucide-react'
import { createClient, getCurrentUser } from '@/lib/supabase/server'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { CartItemRow, type CartOptionSnapshot } from '@/components/cart/cart-item-row'
import {
  getActiveAutoPromos,
  computeEffectivePrice,
} from '@/lib/promotions/auto'

export const metadata: Metadata = { title: 'Mon panier' }
export const instant = false

export default async function CartPage() {
  await io()

  const supabase = await createClient()
  const user = await getCurrentUser()
  if (!user) redirect('/connexion')

  const { data: cart } = await supabase
    .from('carts')
    .select('id, store_id, stores(id, name, slug)')
    .eq('user_id', user.id)
    .maybeSingle()

  if (!cart || !cart.stores) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center">
        <ShoppingBag className="h-12 w-12 text-chocolate-300 mx-auto mb-4" />
        <h1 className="text-2xl font-bold text-ink-900">Votre panier est vide</h1>
        <p className="text-ink-500 mt-2">
          Découvrez nos douceurs et commencez vos achats.
        </p>
        <Button asChild className="mt-6">
          <Link href="/categories">Explorer les catégories</Link>
        </Button>
      </div>
    )
  }

  const { data: items } = await supabase
    .from('cart_items')
    .select(`
      id, quantity, unit_price, notes, selected_options,
      products ( id, slug, name, base_price, availability,
        product_images ( url, is_primary, display_order )
      )
    `)
    .eq('cart_id', cart.id)
    .order('id')

  const store: any = cart.stores

  const autoPromos = await getActiveAutoPromos(cart.store_id)

  let subtotalOriginal = 0
  let subtotalFinal = 0
  const validItems: any[] = []
  const promoSummary = new Map<
    string,
    { name: string; label: string; totalDiscount: number }
  >()

  for (const item of items ?? []) {
    const p: any = item.products
    if (!p) continue
    const imgs = p.product_images ?? []
    const primary =
      imgs.find((i: any) => i.is_primary)?.url ??
      [...imgs].sort((a: any, b: any) => a.display_order - b.display_order)[0]
        ?.url ??
      null

    const basePrice = Number(p.base_price)
    // unit_price stocké = prix catalogue avec options
    const storedUnitPrice = Number(item.unit_price ?? basePrice)

    // 🔥 Promo appliquée sur le prix catalogue avec options
    const effective = computeEffectivePrice(p.id, storedUnitPrice, autoPromos)
    const finalUnitPrice = effective.final

    validItems.push({
      id: item.id,
      quantity: item.quantity,
      unit_price: storedUnitPrice,
      selected_options: (item.selected_options ??
        null) as CartOptionSnapshot[] | null,
      product: {
        id: p.id,
        slug: p.slug,
        name: p.name,
        availability: p.availability,
        image_url: primary,
      },
    })

    subtotalOriginal += storedUnitPrice * item.quantity
    subtotalFinal += finalUnitPrice * item.quantity

    if (effective.discount > 0 && effective.applied_promo) {
      const d = effective.discount * item.quantity
      const existing = promoSummary.get(effective.applied_promo.id)
      if (existing) existing.totalDiscount += d
      else
        promoSummary.set(effective.applied_promo.id, {
          name: effective.applied_promo.name,
          label: effective.applied_promo.label,
          totalDiscount: d,
        })
    }
  }

  const autoDiscountTotal = subtotalOriginal - subtotalFinal
  const autoDiscountLabel =
    promoSummary.size === 0
      ? null
      : promoSummary.size === 1
        ? Array.from(promoSummary.values())[0].label
        : `${promoSummary.size} promos`

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="text-2xl font-bold text-ink-900 mb-6">Mon panier</h1>

      <div className="mb-4 text-sm text-ink-500">
        Boutique :{' '}
        <Link
          href={`/boutiques/${store.slug}`}
          className="text-berry-600 hover:underline font-medium"
        >
          {store.name}
        </Link>
      </div>

      <div className="space-y-3 mb-6">
        {validItems.map((item) => (
          <CartItemRow key={item.id} item={item} />
        ))}
      </div>

      <Card>
        <CardContent className="p-5">
          <div className="flex justify-between text-base mb-2">
            <span className="text-ink-500">Sous-total</span>
            <span className="font-bold text-ink-900 tabular-nums">
              {subtotalOriginal.toLocaleString('fr-FR')} FCFA
            </span>
          </div>

          {autoDiscountTotal > 0 && (
            <div className="flex justify-between text-sm text-success-700 mb-2">
              <span className="inline-flex items-center gap-1">
                <Zap className="h-3.5 w-3.5" />
                Promo auto
                {autoDiscountLabel ? ` (${autoDiscountLabel})` : ''}
              </span>
              <span className="tabular-nums">
                -{autoDiscountTotal.toLocaleString('fr-FR')} FCFA
              </span>
            </div>
          )}

          {autoDiscountTotal > 0 && (
            <div className="flex justify-between text-base mb-2 pt-2 border-t border-cream-200">
              <span className="font-semibold text-ink-900">Total panier</span>
              <span className="font-bold text-ink-900 tabular-nums">
                {subtotalFinal.toLocaleString('fr-FR')} FCFA
              </span>
            </div>
          )}

          <p className="text-xs text-ink-400 mb-4">
            Frais de livraison calculés à l&apos;étape suivante
          </p>
          <Button asChild size="lg" className="w-full">
            <Link href="/commande">Passer la commande</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}