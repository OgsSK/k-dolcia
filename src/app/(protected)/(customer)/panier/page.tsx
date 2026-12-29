import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { io } from 'next/cache'
import { ShoppingBag } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { CartItemRow } from '@/components/cart/cart-item-row'

export const metadata: Metadata = { title: 'Mon panier' }
export const instant = false

export default async function CartPage() {
  await io()

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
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
        <h1 className="text-2xl font-bold text-chocolate-900">Votre panier est vide</h1>
        <p className="text-gray-600 mt-2">Découvrez nos douceurs et commencez vos achats.</p>
        <Button asChild className="mt-6">
          <Link href="/categories">Explorer les catégories</Link>
        </Button>
      </div>
    )
  }

  const { data: items } = await supabase
    .from('cart_items')
    .select(
      `
      id, quantity, unit_price, notes,
      products ( id, slug, name, base_price, availability,
        product_images ( url, is_primary, display_order )
      )
    `
    )
    .eq('cart_id', cart.id)
    .order('id')

  const store: any = cart.stores

  let subtotal = 0
  const validItems: any[] = []

  for (const item of items ?? []) {
    const p: any = item.products
    if (!p) continue
    const imgs = p.product_images ?? []
    const primary =
      imgs.find((i: any) => i.is_primary)?.url ??
      [...imgs].sort((a: any, b: any) => a.display_order - b.display_order)[0]?.url ??
      null

    validItems.push({
      id: item.id,
      quantity: item.quantity,
      unit_price: p.base_price, // prix actuel du produit
      product: {
        id: p.id,
        slug: p.slug,
        name: p.name,
        availability: p.availability,
        image_url: primary,
      },
    })
    subtotal += p.base_price * item.quantity
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="text-2xl font-bold text-chocolate-900 mb-6">Mon panier</h1>

      <div className="mb-4 text-sm text-gray-600">
        Boutique :{' '}
        <Link
          href={`/boutiques/${store.slug}`}
          className="text-chocolate-600 hover:underline font-medium"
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
            <span className="text-gray-600">Sous-total</span>
            <span className="font-bold text-chocolate-900">
              {subtotal.toLocaleString('fr-FR')} FCFA
            </span>
          </div>
          <p className="text-xs text-gray-500 mb-4">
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