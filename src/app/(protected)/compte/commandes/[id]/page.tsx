import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { io } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Alert } from '@/components/ui/alert'

export const metadata: Metadata = { title: 'Ma commande' }
export const instant = false

const statusLabels: Record<string, string> = {
  pending_confirmation: 'En attente de confirmation',
  accepted: 'Acceptée',
  preparing: 'En préparation',
  ready_for_pickup: 'Prête au retrait',
  awaiting_delivery: 'En attente du livreur',
  in_delivery: 'En livraison',
  delivered: 'Livrée',
  completed: 'Terminée',
  refused: 'Refusée',
  cancelled: 'Annulée',
  refund_in_progress: 'Remboursement en cours',
  refunded: 'Remboursée',
}

const statusVariants: Record<string, 'default' | 'success' | 'warning' | 'danger' | 'info'> = {
  pending_confirmation: 'warning',
  accepted: 'info',
  preparing: 'info',
  ready_for_pickup: 'info',
  awaiting_delivery: 'info',
  in_delivery: 'info',
  delivered: 'success',
  completed: 'success',
  refused: 'danger',
  cancelled: 'danger',
  refund_in_progress: 'warning',
  refunded: 'default',
}

export default async function OrderDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ new?: string }>
}) {
  await io()
  const { id } = await params
  const { new: isNew } = await searchParams

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/connexion')

  const { data: order } = await supabase
    .from('orders')
    .select(
      `
      *, stores ( name, slug, phone ),
      order_items ( * ),
      order_status_history ( to_status, notes, created_at )
    `
    )
    .eq('id', id)
    .eq('client_id', user.id)
    .maybeSingle()

  if (!order) notFound()

  const store: any = order.stores
  const items = order.order_items ?? []
  const history = (order.order_status_history ?? []).sort(
    (a: any, b: any) =>
      new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
  )

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 space-y-6">
      {isNew && (
        <Alert variant="success">
          ✅ Commande confirmée ! Le vendeur va l&apos;accepter sous peu.
        </Alert>
      )}

      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-chocolate-900">
            Commande {order.order_number}
          </h1>
          <p className="text-sm text-gray-600 mt-1">
            Passée le {new Date(order.created_at).toLocaleString('fr-FR')}
          </p>
        </div>
        <Badge variant={statusVariants[order.status] ?? 'default'}>
          {statusLabels[order.status] ?? order.status}
        </Badge>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Articles</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          {items.map((it: any) => (
            <div key={it.id} className="flex justify-between">
              <span>
                {it.product_name} × {it.quantity}
              </span>
              <span className="font-medium">
                {it.line_total.toLocaleString('fr-FR')} FCFA
              </span>
            </div>
          ))}
          <div className="flex justify-between pt-2 border-t">
            <span className="text-gray-600">Sous-total</span>
            <span>{order.subtotal.toLocaleString('fr-FR')} FCFA</span>
          </div>
          {order.delivery_fee > 0 && (
            <div className="flex justify-between">
              <span className="text-gray-600">Livraison</span>
              <span>{order.delivery_fee.toLocaleString('fr-FR')} FCFA</span>
            </div>
          )}
          <div className="flex justify-between pt-2 border-t font-bold">
            <span>Total</span>
            <span>{order.total.toLocaleString('fr-FR')} FCFA</span>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            {order.delivery_mode === 'click_and_collect' ? 'Retrait' : 'Livraison'}
          </CardTitle>
        </CardHeader>
        <CardContent className="text-sm space-y-1">
          {order.delivery_mode === 'click_and_collect' ? (
            <p className="text-gray-700">
              À récupérer chez{' '}
              <Link href={`/boutiques/${store.slug}`} className="text-chocolate-600 hover:underline">
                {store.name}
              </Link>
            </p>
          ) : (
            <>
              {order.delivery_address && (
                <>
                  <p className="font-medium">{order.delivery_address.label}</p>
                  <p className="text-gray-700">
                    {order.delivery_address.district}, {order.delivery_address.city}
                  </p>
                  {order.delivery_address.landmark && (
                    <p className="text-gray-600">Point de repère : {order.delivery_address.landmark}</p>
                  )}
                  <p className="text-gray-600">Tél : {order.delivery_address.phone}</p>
                </>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {history.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Historique</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {history.map((h: any, i: number) => (
              <div key={i} className="flex gap-3">
                <div className="w-2 h-2 rounded-full bg-chocolate-500 mt-1.5 shrink-0" />
                <div>
                  <p className="font-medium text-chocolate-900">
                    {statusLabels[h.to_status] ?? h.to_status}
                  </p>
                  <p className="text-xs text-gray-500">
                    {new Date(h.created_at).toLocaleString('fr-FR')}
                  </p>
                  {h.notes && <p className="text-gray-600 mt-0.5">{h.notes}</p>}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <div className="flex gap-3">
        <Link
          href="/compte/commandes"
          className="text-sm text-chocolate-600 hover:underline"
        >
          ← Retour à mes commandes
        </Link>
      </div>
    </div>
  )
}