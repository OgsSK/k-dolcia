// src/app/(protected)/admin/commandes/[id]/page.tsx

import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { io } from 'next/cache'
import {
  ArrowLeft,
  MapPin,
  Phone,
  User,
  Store,
  Truck,
  KeyRound,
} from 'lucide-react'
import { createClient, getCurrentUser } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Alert } from '@/components/ui/alert'
import { AdminOrderActions } from '@/components/admin/admin-order-actions'
import { ValidateOtpForm } from '@/components/orders/validate-otp-form'

export const metadata: Metadata = { title: 'Commande — Admin' }
export const instant = false

const STATUS_LABELS: Record<string, string> = {
  pending_confirmation: 'En attente',
  accepted: 'Acceptée',
  preparing: 'En préparation',
  ready_for_pickup: 'Prête au retrait',
  awaiting_delivery: 'En attente livraison',
  in_delivery: 'En livraison',
  delivered: 'Livrée',
  completed: 'Terminée',
  refused: 'Refusée',
  cancelled: 'Annulée',
  refund_in_progress: 'Remboursement en cours',
  refunded: 'Remboursée',
}

const STATUS_VARIANTS: Record<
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

const CANCELLABLE = [
  'pending_confirmation',
  'accepted',
  'preparing',
  'ready_for_pickup',
  'awaiting_delivery',
]

const OTP_ELIGIBLE_STATUSES = [
  'ready_for_pickup',
  'awaiting_delivery',
  'in_delivery',
]

export default async function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  await io()
  const { id } = await params

  const supabase = await createClient()
  const user = await getCurrentUser()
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

  const { data: order } = await createAdminClient()
    .from('orders')
    .select(
      `
      *, client_id,
      stores ( id, name, slug, phone, city, district ),
      order_items ( * ),
      order_status_history ( to_status, notes, created_at )
    `
    )
    .eq('id', id)
    .maybeSingle()

  if (!order) notFound()

  const [clientRes, sellerRes] = await Promise.all([
    supabase
      .from('user_profiles')
      .select('first_name, last_name, phone, email')
      .eq('id', order.client_id)
      .single(),
    supabase
      .from('seller_profiles')
      .select('user_id, business_name, contact_phone')
      .eq('id', (order.stores as any)?.seller_id ?? '')
      .maybeSingle(),
  ])

  const client = clientRes.data
  const store: any = order.stores
  const items = order.order_items ?? []
  const history = (order.order_status_history ?? []).sort(
    (a: any, b: any) =>
      new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
  )
  const addr: any = order.delivery_address
  const isCancellable = CANCELLABLE.includes(order.status)
  const showOtpValidation = OTP_ELIGIBLE_STATUSES.includes(order.status)

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 lg:px-8 space-y-6">
      <Link
        href="/admin/commandes"
        className="inline-flex items-center gap-1 text-sm text-berry-600 hover:underline"
      >
        <ArrowLeft className="h-4 w-4" />
        Retour aux commandes
      </Link>

      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-ink-900">
            {order.order_number}
          </h1>
          <p className="text-sm text-ink-500 mt-1">
            {new Date(order.created_at).toLocaleString('fr-FR', {
              day: '2-digit',
              month: 'long',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            })}
          </p>
        </div>
        <Badge variant={STATUS_VARIANTS[order.status] ?? 'default'}>
          {STATUS_LABELS[order.status] ?? order.status}
        </Badge>
      </div>

      {order.status === 'cancelled' && order.cancelled_reason && (
        <Alert variant="danger">
          <strong>Annulée :</strong> {order.cancelled_reason}
        </Alert>
      )}

      {isCancellable && <AdminOrderActions orderId={order.id} />}

      {/* ✅ Validation OTP de remise (admin peut valider à la place du vendeur/livreur) */}
      {showOtpValidation && (
        <Card className="border-berry-300 ring-1 ring-berry-100">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-berry-600" />
              Validation du code de remise
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ValidateOtpForm
              orderId={order.id}
              isPickup={order.delivery_mode === 'click_and_collect'}
            />
          </CardContent>
        </Card>
      )}

      {/* Client + boutique */}
      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <User className="h-4 w-4 text-berry-600" />
              Client
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm space-y-1">
            <p className="font-medium text-ink-900">
              {client?.first_name} {client?.last_name}
            </p>
            {client?.phone && (
              <p className="flex items-center gap-1.5 text-ink-600">
                <Phone className="h-3 w-3" />
                {client.phone}
              </p>
            )}
            {client?.email && (
              <p className="text-xs text-ink-500">{client.email}</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Store className="h-4 w-4 text-berry-600" />
              Boutique
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm space-y-1">
            <p className="font-medium text-ink-900">
              {store?.name ?? 'Boutique supprimée'}
            </p>
            {store?.phone && (
              <p className="flex items-center gap-1.5 text-ink-600">
                <Phone className="h-3 w-3" />
                {store.phone}
              </p>
            )}
            {(store?.city || store?.district) && (
              <p className="text-xs text-ink-500">
                {[store.district, store.city].filter(Boolean).join(', ')}
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Delivery */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            {order.delivery_mode === 'click_and_collect' ? (
              <>
                <Store className="h-4 w-4 text-berry-600" />
                Retrait en boutique
              </>
            ) : (
              <>
                <Truck className="h-4 w-4 text-berry-600" />
                Livraison
              </>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent className="text-sm space-y-1">
          {order.delivery_mode === 'click_and_collect' ? (
            <p className="text-ink-600">
              Le client récupère sa commande chez le vendeur.
            </p>
          ) : addr ? (
            <>
              <p className="font-medium text-ink-900 flex items-center gap-1.5">
                <MapPin className="h-3 w-3" />
                {addr.label}
              </p>
              <p className="text-ink-700">
                {addr.district}, {addr.city}
              </p>
              {addr.street && <p className="text-ink-600">{addr.street}</p>}
              {addr.landmark && (
                <p className="text-ink-500 text-xs">
                  Point de repère : {addr.landmark}
                </p>
              )}
              {addr.phone && (
                <p className="text-ink-600 flex items-center gap-1 mt-1">
                  <Phone className="h-3 w-3" />
                  {addr.phone}
                </p>
              )}
            </>
          ) : (
            <p className="text-ink-400">Adresse non renseignée</p>
          )}
        </CardContent>
      </Card>

      {/* Articles + finances */}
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
              className="flex justify-between gap-4 py-2 border-b border-cream-300 last:border-0"
            >
              <div className="flex-1">
                <p className="font-medium text-ink-900">
                  {it.product_name}
                </p>
                <p className="text-sm text-ink-500">
                  {it.quantity} × {it.unit_price.toLocaleString('fr-FR')} F
                </p>
              </div>
              <p className="font-medium text-ink-900 shrink-0 tabular-nums">
                {it.line_total.toLocaleString('fr-FR')} F
              </p>
            </div>
          ))}
          <div className="pt-3 space-y-1 text-sm border-t border-cream-300">
            <div className="flex justify-between text-ink-600">
              <span>Sous-total</span>
              <span className="tabular-nums">
                {order.subtotal.toLocaleString('fr-FR')} F
              </span>
            </div>
            {order.delivery_fee > 0 && (
              <div className="flex justify-between text-ink-600">
                <span>Livraison</span>
                <span className="tabular-nums">
                  {order.delivery_fee.toLocaleString('fr-FR')} F
                </span>
              </div>
            )}
            <div className="flex justify-between font-bold text-base pt-2 border-t border-cream-300">
              <span>Total client</span>
              <span className="tabular-nums">
                {order.total.toLocaleString('fr-FR')} F
              </span>
            </div>
            <div className="mt-3 pt-3 border-t border-cream-300 text-xs space-y-1">
              <div className="flex justify-between text-ink-500">
                <span>
                  Commission K&apos;Dolcia ({order.commission_rate}%)
                </span>
                <span className="tabular-nums text-danger-600">
                  {order.commission_amount?.toLocaleString('fr-FR')} F
                </span>
              </div>
              <div className="flex justify-between text-ink-700 font-medium">
                <span>Net vendeur</span>
                <span className="tabular-nums text-success-600">
                  {order.seller_net_amount?.toLocaleString('fr-FR')} F
                </span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {order.client_notes && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Notes du client</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-ink-700 whitespace-pre-line">
              {order.client_notes}
            </p>
          </CardContent>
        </Card>
      )}

      {history.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Historique</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {history.map((h: any, i: number) => (
              <div key={i} className="flex gap-3">
                <div className="w-2 h-2 rounded-full bg-berry-500 mt-1.5 shrink-0" />
                <div>
                  <p className="font-medium text-ink-900">
                    {STATUS_LABELS[h.to_status] ?? h.to_status}
                  </p>
                  <p className="text-xs text-ink-400">
                    {new Date(h.created_at).toLocaleString('fr-FR')}
                  </p>
                  {h.notes && (
                    <p className="text-ink-600 mt-0.5">{h.notes}</p>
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