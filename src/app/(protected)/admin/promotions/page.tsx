import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { io } from 'next/cache'
import { Tag } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  AdminPromotionsList,
  type AdminPromotionItem,
} from '@/components/admin/admin-promotions-list'

export const metadata: Metadata = { title: 'Promotions — Admin' }
export const instant = false

export default async function AdminPromotionsPage() {
  await io()

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/connexion')

  const { data: profile } = await supabase
    .from('user_profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  if (
    !profile ||
    (profile.role !== 'admin' && profile.role !== 'super_admin')
  ) {
    redirect('/')
  }

  const admin = createAdminClient()

  const { data: promotionsRaw } = await admin
    .from('promotions')
    .select(
      `
      id, name, description, code, type, value,
      min_order_amount, max_discount_amount,
      starts_at, ends_at, max_uses, max_uses_per_user,
      current_uses, is_active, store_id,
      stores ( name )
    `
    )
    .order('created_at', { ascending: false })

  const { data: stores } = await admin
    .from('stores')
    .select('id, name')
    .eq('is_active', true)
    .eq('moderation_status', 'approved')
    .order('name')

  const promotions: AdminPromotionItem[] = (promotionsRaw ?? []).map(
    (p: any) => ({
      id: p.id,
      name: p.name,
      description: p.description,
      code: p.code,
      type: p.type,
      value: p.value,
      min_order_amount: p.min_order_amount,
      max_discount_amount: p.max_discount_amount,
      starts_at: p.starts_at,
      ends_at: p.ends_at,
      max_uses: p.max_uses,
      max_uses_per_user: p.max_uses_per_user,
      current_uses: p.current_uses,
      is_active: p.is_active,
      store_id: p.store_id,
      store_name: p.stores?.name ?? null,
    })
  )

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink-900">Promotions</h1>
        <p className="text-sm text-ink-500 mt-1">
          Créez des promotions globales ou par boutique, suivez celles des
          vendeurs
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Tag className="h-4 w-4 text-berry-600" />
            Codes promo
          </CardTitle>
          <CardDescription>
            Les promotions globales s&apos;appliquent sur toutes les boutiques.
            Les promotions spécifiques ne fonctionnent que sur leur boutique.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <AdminPromotionsList
            promotions={promotions}
            stores={stores ?? []}
          />
        </CardContent>
      </Card>
    </div>
  )
}