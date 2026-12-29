import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { io } from 'next/cache'
import { ArrowLeft, MapPin, Phone, Store, Truck, User } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Alert } from '@/components/ui/alert'
import { OrderActions } from '@/components/seller/order-actions'

export const metadata: Metadata = { title: 'Commande' }
export const instant = false

const statusLabels: Record<string, string> = {
  pending_confirmation: 'En attente de confirmation',
  accepted: 'Acceptée',
  preparing: 'En préparation',
  ready_for_pickup: 'Prête au retrait',
  awaiting_delivery: 'En attente de livraison',
  in_delivery: 'En livraison',
  delivered: 'Livrée',
  completed: 'Terminée',
  refused: 'Refusée',
  cancelled: 'Annulée',
  refund_in_progress: 'Remboursement en cours',
  refunded: 'Remboursée',
}

const statusVariants: Record<
  string,
  'default' | 'success' | 'warning' | 'danger' | 'info'
> = {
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

export default async function SellerOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  await io()
  const { id } = await params

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/connexion')

  // RLS : seul le vendeur propriétaire peut lire cette commande
  const { data: order } = await supabase
    .from('orders')
    .select(
      `
      id, order_number, status, delivery_mode, total, subtotal, delivery_fee,
      commission_rate, commission_amount, seller_net_amount,
      created_at, accepted_at, ready_at, delivered_at,
      delivery_address, client_notes, refusal_reason,
      client_id,
      order_items ( id, product_name, quantity, unit_price, line_total, notes ),
      order_status_history ( to_status, notes, created_at, changed_by )
    `
    )
    .eq('id', id)
    .maybeSingle()

  if (!order) notFound()

  // Profil client (RLS : autorisé car le client a commandé chez ce vendeur)
  const { data: client } = await supabase
    .from('user_profiles')
    .select('first_name, last_name, phone, email')
    .eq('id', order.client_id)
    .maybeSingle()

  const items = order.order_items ?? []
  const history = (order.order_status_history ?? []).sort(
    (a: any, b: any) =>
      new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
  )
  const addr: any = order.delivery_address

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 space-y-6">
      <Link
        href="/vendeur/commandes"
        className="inline-flex items-center gap-1 text-sm text-chocolate-600 hover:underline"
      >
        <ArrowLeft className="h-4 w-4" />
        Retour aux commandes
      </Link>

      {/* Header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-chocolate-900">
            {order.order_number}
          </h1>
          <p className="text-sm text-gray-600 mt-1">
            Reçue le{' '}
            {new Date(order.created_at).toLocaleString('fr-FR', {
              day: '2-digit',
              month: 'long',
              hour: '2-digit',
              minute: '2-digit',
            })}
          </p>
        </div>
        <Badge variant={statusVariants[order.status] ?? 'default'}>
          {statusLabels[order.status] ?? order.status}
        </Badge>
      </div>

      {order.status === 'refused' && order.refusal_reason && (
        <Alert variant="danger">
          <strong>Motif du refus :</strong> {order.refusal_reason}
        </Alert>
      )}

      {/* Actions */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Actions</CardTitle>
        </CardHeader>
        <CardContent>
          <OrderActions
            orderId={order.id}
            status={order.status}
            deliveryMode={order.delivery_mode}
          />
        </CardContent>
      </Card>

      {/* Client */}
      {client && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <User className="h-4 w-4 text-chocolate-600" />
              Client
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm space-y-2">
            <p className="font-medium text-chocolate-900">
              {client.first_name} {client.last_name}
            </p>
            {client.phone && (
              <p className="flex items-center gap-2 text-gray-700">
                <Phone className="h-3 w-3" />
                <a
                  href={`tel:${client.phone}`}
                  className="hover:text-chocolate-600"
                >
                  {client.phone}
                </a>
              </p>
            )}
            {client.email && (
              <p className="text-gray-600 text-xs">{client.email}</p>
            )}
          </CardContent>
        </Card>
      )}

      {/* Mode de récupération */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            {order.delivery_mode === 'click_and_collect' ? (
              <>
                <Store className="h-4 w-4 text-chocolate-600" />
                Retrait en boutique
              </>
            ) : (
              <>
                <Truck className="h-4 w-4 text-chocolate-600" />
                Livraison
              </>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent className="text-sm space-y-1">
          {order.delivery_mode === 'click_and_collect' ? (
            <p className="text-gray-700">
              Le client viendra récupérer sa commande à votre boutique.
            </p>
          ) : addr ? (
            <>
              <p className="font-medium text-chocolate-900 flex items-center gap-1">
                <MapPin className="h-3 w-3" />
                {addr.label}
              </p>
              <p className="text-gray-700">
                {addr.district}, {addr.city}
              </p>
              {addr.street && (
                <p className="text-gray-700">{addr.street}</p>
              )}
              {addr.landmark && (
                <p className="text-gray-600">
                  Point de repère : {addr.landmark}
                </p>
              )}
              {addr.phone && (
                <p className="text-gray-600 flex items-center gap-1 mt-2">
                  <Phone className="h-3 w-3" />
                  {addr.phone}
                </p>
              )}
            </>
          ) : (
            <p className="text-gray-500">Adresse non renseignée</p>
          )}
        </CardContent>
      </Card>

      {/* Articles */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Articles ({items.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {items.map((it: any) => (
            <div
              key={it.id}
              className="flex justify-between gap-4 py-2 border-b border-chocolate-100 last:border-0"
            >
              <div className="flex-1">
                <p className="font-medium text-chocolate-900">
                  {it.product_name}
                </p>
                <p className="text-sm text-gray-600">
                  {it.quantity} × {it.unit_price.toLocaleString('fr-FR')} FCFA
                </p>
                {it.notes && (
                  <p className="text-xs text-amber-700 mt-1 bg-amber-50 px-2 py-1 rounded inline-block">
                    📝 {it.notes}
                  </p>
                )}
              </div>
              <p className="font-medium text-chocolate-900 shrink-0">
                {it.line_total.toLocaleString('fr-FR')} FCFA
              </p>
            </div>
          ))}

          <div className="pt-3 space-y-1 text-sm">
            <div className="flex justify-between text-gray-600">
              <span>Sous-total</span>
              <span>{order.subtotal.toLocaleString('fr-FR')} FCFA</span>
            </div>
            {order.delivery_fee > 0 && (
              <div className="flex justify-between text-gray-600">
                <span>Livraison</span>
                <span>{order.delivery_fee.toLocaleString('fr-FR')} FCFA</span>
              </div>
            )}
            <div className="flex justify-between font-bold text-base pt-2 border-t border-chocolate-100">
              <span className="text-chocolate-900">Total client</span>
              <span className="text-chocolate-900">
                {order.total.toLocaleString('fr-FR')} FCFA
              </span>
            </div>
            {order.commission_amount && (
              <div className="mt-3 pt-3 border-t border-chocolate-100 space-y-1 text-xs">
                <div className="flex justify-between text-gray-600">
                  <span>Commission K&apos;Dolcia ({order.commission_rate}%)</span>
                  <span>-{order.commission_amount.toLocaleString('fr-FR')} FCFA</span>
                </div>
                <div className="flex justify-between font-semibold text-chocolate-700">
                  <span>Votre part</span>
                  <span>
                    {order.seller_net_amount?.toLocaleString('fr-FR')} FCFA
                  </span>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Notes client */}
      {order.client_notes && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Notes du client</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-gray-700 whitespace-pre-line">
              {order.client_notes}
            </p>
          </CardContent>
        </Card>
      )}

      {/* Historique */}
      {history.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Historique</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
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
                  {h.notes && (
                    <p className="text-gray-600 mt-0.5">{h.notes}</p>
                  )}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  )
}