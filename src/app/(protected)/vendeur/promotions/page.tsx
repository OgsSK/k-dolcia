import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { io } from 'next/cache'
import { ArrowLeft, Tag } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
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

export const metadata: Metadata = { title: 'Promotions — Vendeur' }
export const instant = false

export default async function VendeurPromotionsPage() {
  await io()

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/connexion')

  const { data: seller } = await supabase
    .from('seller_profiles')
    .select('id, status')
    .eq('user_id', user.id)
    .maybeSingle()

  if (!seller || seller.status !== 'approved') redirect('/vendeur')

  const { data: promotions } = await supabase
    .from('promotions')
    .select(
      'id, name, description, code, type, value, min_order_amount, max_discount_amount, starts_at, ends_at, max_uses, max_uses_per_user, current_uses, is_active'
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
          Créez des codes promo pour attirer de nouveaux clients
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Tag className="h-4 w-4 text-berry-600" />
            Codes promo
          </CardTitle>
          <CardDescription>
            Les clients saisiront ces codes au moment du paiement
          </CardDescription>
        </CardHeader>
        <CardContent>
          <PromotionsList
            promotions={(promotions ?? []) as PromotionItem[]}
          />
        </CardContent>
      </Card>
    </div>
  )
}