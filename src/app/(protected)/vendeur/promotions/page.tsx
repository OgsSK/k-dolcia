import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { io } from 'next/cache'
import { ArrowLeft, Tag } from 'lucide-react'
import { createClient, getCurrentUser } from '@/lib/supabase/server'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  PromotionsList,
  type PromotionItem,
} from '@/components/seller/promotions-list'
import type { PromotionProductOption } from '@/components/seller/promotion-form'

export const metadata: Metadata = { title: 'Promotions — Vendeur' }
export const instant = false

export default async function VendeurPromotionsPage() {
  await io()

  const supabase = await createClient()
  const user = await getCurrentUser()
  if (!user) redirect('/connexion')

  const { data: seller } = await supabase
    .from('seller_profiles')
    .select('id, status')
    .eq('user_id', user.id)
    .maybeSingle()

  if (!seller || seller.status !== 'approved') redirect('/vendeur')

  // Boutique active + produits pour le sélecteur "promo auto ciblée"
  const { data: store } = await supabase
    .from('stores')
    .select('id')
    .eq('seller_id', seller.id)
    .is('deleted_at', null)
    .maybeSingle()

  const { data: productsRaw } = store
    ? await supabase
        .from('products')
        .select(
          'id, name, base_price, product_images(url, is_primary, display_order)'
        )
        .eq('store_id', store.id)
        .eq('is_active', true)
        .eq('moderation_status', 'approved')
        .order('name')
    : { data: [] }

  const promotionProducts: PromotionProductOption[] = (productsRaw ?? []).map(
    (p: any) => {
      const imgs = p.product_images ?? []
      const primary =
        imgs.find((i: any) => i.is_primary)?.url ??
        [...imgs].sort(
          (a: any, b: any) => a.display_order - b.display_order
        )[0]?.url ??
        null
      return {
        id: p.id,
        name: p.name,
        base_price: Number(p.base_price),
        image_url: primary,
      }
    }
  )

  const { data: promotions } = await supabase
    .from('promotions')
    .select(
      'id, name, description, code, scope, scope_ids, type, value, min_order_amount, max_discount_amount, starts_at, ends_at, max_uses, max_uses_per_user, current_uses, is_active'
    )
    .eq('seller_id', seller.id)
    .order('created_at', { ascending: false })

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 lg:px-8 space-y-6">
      <Link
        href="/vendeur"
        className="inline-flex items-center gap-1 text-sm text-berry-600 hover:underline"
      >
        <ArrowLeft className="h-4 w-4" />
        Retour au dashboard
      </Link>

      <div>
        <h1 className="font-serif text-2xl font-bold text-ink-900">
          Mes promotions
        </h1>
        <p className="text-sm text-ink-500 mt-1">
          Codes promo à saisir au paiement ou promos automatiques visibles sur
          vos produits
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Tag className="h-4 w-4 text-berry-600" />
            Promotions
          </CardTitle>
          <CardDescription>
            Code promo (saisie manuelle au checkout) ou promo automatique
            (appliquée directement sur le prix des produits)
          </CardDescription>
        </CardHeader>
        <CardContent>
          <PromotionsList
            promotions={(promotions ?? []) as PromotionItem[]}
            products={promotionProducts}
          />
        </CardContent>
      </Card>
    </div>
  )
}