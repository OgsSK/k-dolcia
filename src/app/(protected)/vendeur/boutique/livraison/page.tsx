import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { io } from 'next/cache'
import { ArrowLeft } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { StoreDeliveryOptionsForm } from '@/components/seller/store-delivery-options-form'
import { DeliveryZonesManager } from '@/components/seller/delivery-zones-manager'

export const metadata: Metadata = { title: 'Livraison' }
export const instant = false

export default async function StoreDeliveryPage() {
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

  const { data: store } = await supabase
    .from('stores')
    .select('id, accepts_delivery, accepts_pickup')
    .eq('seller_id', seller.id)
    .maybeSingle()

  if (!store) redirect('/vendeur')

  const { data: zones } = await supabase
    .from('delivery_zones')
    .select(
      'id, name, city, fee, min_order_amount, estimated_minutes, is_active'
    )
    .eq('store_id', store.id)
    .order('created_at', { ascending: false })

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 lg:px-8 space-y-6">
      <Link
        href="/vendeur/boutique"
        className="inline-flex items-center gap-1 text-sm text-berry-600 hover:underline"
      >
        <ArrowLeft className="h-4 w-4" />
        Retour à ma boutique
      </Link>

      <div>
        <h1 className="text-2xl font-bold text-ink-900">Livraison</h1>
        <p className="text-sm text-ink-500 mt-1">
          Modes de récupération et zones desservies
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Modes de récupération
          </CardTitle>
          <CardDescription>
            Activez les modes que vous proposez aux clients
          </CardDescription>
        </CardHeader>
        <CardContent>
          <StoreDeliveryOptionsForm
            initialDelivery={store.accepts_delivery}
            initialPickup={store.accepts_pickup}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Zones de livraison
          </CardTitle>
          <CardDescription>
            Définissez les quartiers que vous livrez et les frais associés
          </CardDescription>
        </CardHeader>
        <CardContent>
          <DeliveryZonesManager
            acceptsDelivery={store.accepts_delivery}
            zones={(zones ?? []).map((z: any) => ({
              id: z.id,
              name: z.name,
              city: z.city,
              fee: z.fee,
              min_order_amount: z.min_order_amount,
              estimated_minutes: z.estimated_minutes,
              is_active: z.is_active,
            }))}
          />
        </CardContent>
      </Card>
    </div>
  )
}