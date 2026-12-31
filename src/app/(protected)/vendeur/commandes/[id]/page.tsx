// src/app/(protected)/vendeur/commandes/[id]/page.tsx

import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { io } from 'next/cache'
import {
  MapPin,
  Phone,
  Mail,
  Store,
  Truck,
  User,
  Smartphone,
  MessageCircle,
  ExternalLink,
  KeyRound,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Alert } from '@/components/ui/alert'
import { CopyButton } from '@/components/ui/copy-button'
import { OrderActions } from '@/components/seller/order-actions'
import { PaymentVerificationPanel } from '@/components/seller/payment-verification-panel'
import { SellerRefundPanel } from '@/components/refunds/seller-refund-panel'
import { OrderBackButton } from '@/components/seller/order-back-button'
import { ValidateOtpForm } from '@/components/orders/validate-otp-form'
import { AssignDriverSelect } from '@/components/seller/assign-driver-select'
import { fetchRefundWithMessages } from '@/lib/refunds-helpers'

export const metadata: Metadata = { title: 'Commande' }
export const instant = false

const statusLabels: Record<string, string> = {
  pending_confirmation: 'En attente de confirmation',
  awaiting_payment: 'En attente de paiement',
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
  awaiting_payment: 'warning',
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

const paymentMethodLabels: Record<string, string> = {
  cash_on_delivery: 'Paiement à la livraison',
  online_transfer: 'Paiement mobile (transfert)',
}

const paymentStatusLabels: Record<string, string> = {
  pending: 'En attente',
  processing: 'En vérification',
  succeeded: 'Payé',
  failed: 'Échec',
  cancelled: 'Annulé',
  refunded: 'Remboursé',
  partially_refunded: 'Partiellement remboursé',
}

const OTP_ELIGIBLE_STATUSES = [
  'ready_for_pickup',
  'awaiting_delivery',
  'in_delivery',
]

const ASSIGNABLE_STATUSES = [
  'accepted',
  'preparing',
  'ready_for_pickup',
  'awaiting_delivery',
  'in_delivery',
]

function cleanTel(phone: string) {
  return phone.replace(/[^\d+]/g, '')
}

function toWhatsAppNumber(phone: string) {
  const digits = phone.replace(/\D/g, '')
  if (digits.startsWith('223')) return digits
  if (digits.length === 8) return `223${digits}`
  return digits
}

export default async function SellerOrderDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ from?: string }>
}) {
  await io()
  const { id } = await params
  const sp = await searchParams

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/connexion')

  const { data: order } = await supabase
    .from('orders')
    .select(
      `
      id, order_number, status, delivery_mode, total, subtotal, delivery_fee,
      commission_rate, commission_amount, seller_net_amount,
      payment_method, payment_status, payment_reference,
      payment_sender_phone, payment_sender_name, payment_proof_url,
      payment_disputed_at, payment_dispute_reason,
      created_at, accepted_at, ready_at, delivered_at,
      delivery_address, client_notes, refusal_reason,
      client_id, store_id, driver_id,
      stores (
        name, mobile_money_number, online_payment_instructions,
        mobile_money_provider, mobile_money_provider_label
      ),
      order_items ( id, product_name, quantity, unit_price, line_total, notes ),
      order_status_history ( to_status, notes, created_at, changed_by )
    `
    )
    .eq('id', id)
    .maybeSingle()

  if (!order) notFound()

  const { data: client } = await supabase
    .from('user_profiles')
    .select('first_name, last_name, phone, email')
    .eq('id', order.client_id)
    .maybeSingle()

  // ✅ Livreurs actifs de la boutique (pour le sélecteur d'assignation)
  const { data: drivers } = await supabase
    .from('drivers')
    .select('id, full_name, phone')
    .eq('store_id', order.store_id)
    .eq('is_active', true)
    .eq('is_suspended', false)
    .order('full_name')

  const refundData = await fetchRefundWithMessages(order.id)

  const items = order.order_items ?? []
  const history = (order.order_status_history ?? []).sort(
    (a: any, b: any) =>
      new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
  )
  const addr: any = order.delivery_address
  const store: any = order.stores

  const isAwaitingPayment = order.status === 'awaiting_payment'
  const showOtpValidation = OTP_ELIGIBLE_STATUSES.includes(order.status)
  const canAssignDriver =
    order.delivery_mode !== 'click_and_collect' &&
    ASSIGNABLE_STATUSES.includes(order.status)

  const fullAddress = addr
    ? [
        addr.street,
        addr.district,
        addr.city,
        addr.landmark ? `Repère : ${addr.landmark}` : null,
      ]
        .filter(Boolean)
        .join(', ')
    : ''

  const mapsUrl =
    addr?.latitude != null && addr?.longitude != null
      ? `https://www.google.com/maps/search/?api=1&query=${addr.latitude},${addr.longitude}`
      : fullAddress
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
          fullAddress
        )}`
      : null

  const clientDisplayName =
    [client?.first_name, client?.last_name].filter(Boolean).join(' ') ||
    client?.email ||
    'Client'

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 space-y-6">
      <OrderBackButton
        fallbackHref="/vendeur/commandes"
        label={sp.from === 'notifications' ? 'Retour aux notifications' : 'Retour'}
      />

      {/* Header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-2xl font-bold text-ink-900">
              {order.order_number}
            </h1>
            <CopyButton value={order.order_number} label="Copier le n°" />
          </div>
          <p className="text-sm text-ink-500 mt-1">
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

      {/* Vérification du paiement */}
      {isAwaitingPayment && (
        <div id="payment-verification" className="scroll-mt-24">
          <PaymentVerificationPanel
            orderId={order.id}
            orderNumber={order.order_number}
            amount={order.total}
            reference={order.payment_reference}
            senderPhone={order.payment_sender_phone}
            senderName={order.payment_sender_name}
            proofUrl={order.payment_proof_url}
            mobileMoneyNumber={store?.mobile_money_number ?? null}
            provider={store?.mobile_money_provider ?? null}
            providerLabel={store?.mobile_money_provider_label ?? null}
          />
        </div>
      )}

      {/* ✅ Assignation livreur */}
      {canAssignDriver && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Truck className="h-4 w-4 text-berry-600" />
              Livreur assigné
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm">
            {drivers && drivers.length > 0 ? (
              <AssignDriverSelect
                orderId={order.id}
                currentDriverId={order.driver_id ?? null}
                drivers={drivers}
              />
            ) : (
              <div className="space-y-2">
                <p className="text-ink-500">
                  Aucun livreur actif dans votre boutique.
                </p>
                <Link
                  href="/vendeur/livreurs"
                  className="inline-flex items-center gap-1 text-berry-600 hover:underline text-sm font-medium"
                >
                  Inviter un livreur →
                </Link>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* ✅ Validation OTP de remise */}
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

      {/* Récap paiement */}
      {order.payment_method && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Smartphone className="h-4 w-4 text-berry-600" />
              Paiement
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm space-y-2">
            <div className="flex justify-between">
              <span className="text-ink-500">Mode choisi</span>
              <span className="font-medium text-ink-900">
                {paymentMethodLabels[order.payment_method] ??
                  order.payment_method}
              </span>
            </div>
            {order.payment_status && (
              <div className="flex justify-between">
                <span className="text-ink-500">Statut</span>
                <Badge
                  variant={
                    order.payment_status === 'succeeded'
                      ? 'success'
                      : order.payment_status === 'pending' ||
                        order.payment_status === 'processing'
                      ? 'warning'
                      : order.payment_status === 'refunded'
                      ? 'default'
                      : 'danger'
                  }
                >
                  {paymentStatusLabels[order.payment_status] ??
                    order.payment_status}
                </Badge>
              </div>
            )}
            {order.payment_reference && (
              <div className="flex justify-between gap-3 items-center">
                <span className="text-ink-500">Référence</span>
                <span className="flex items-center gap-1.5">
                  <span className="font-mono text-xs text-ink-700 break-all">
                    {order.payment_reference}
                  </span>
                  <CopyButton value={order.payment_reference} label="" />
                </span>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Remboursement */}
      {refundData && (
        <SellerRefundPanel
          refund={refundData.refund}
          orderId={order.id}
          orderTotal={order.total}
          messages={refundData.messages}
        />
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
              <User className="h-4 w-4 text-berry-600" />
              Client
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm space-y-2">
            <p className="font-medium text-ink-900">{clientDisplayName}</p>

            {client.phone && (
              <div className="flex items-center gap-2 flex-wrap">
                <a
                  href={`tel:${cleanTel(client.phone)}`}
                  className="inline-flex items-center gap-1.5 text-ink-700 hover:text-berry-600"
                >
                  <Phone className="h-3 w-3" />
                  {client.phone}
                </a>
                <a
                  href={`https://wa.me/${toWhatsAppNumber(client.phone)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-md bg-success-50 px-2 py-0.5 text-xs font-medium text-success-700 hover:bg-success-100"
                >
                  <MessageCircle className="h-3 w-3" />
                  WhatsApp
                </a>
              </div>
            )}

            {client.email && (
              <div className="flex items-center gap-2 flex-wrap">
                <a
                  href={`mailto:${client.email}`}
                  className="inline-flex items-center gap-1.5 text-ink-500 hover:text-berry-600 text-xs"
                >
                  <Mail className="h-3 w-3" />
                  {client.email}
                </a>
                <CopyButton value={client.email} label="" />
              </div>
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
        <CardContent className="text-sm space-y-1.5">
          {order.delivery_mode === 'click_and_collect' ? (
            <p className="text-ink-700">
              Le client viendra récupérer sa commande à votre boutique.
            </p>
          ) : addr ? (
            <>
              <div className="flex items-start justify-between gap-2">
                <p className="font-medium text-ink-900 flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-berry-600 shrink-0" />
                  {addr.label}
                </p>
                {fullAddress && (
                  <CopyButton value={fullAddress} label="Copier l'adresse" />
                )}
              </div>

              <p className="text-ink-700">
                {addr.district}
                {addr.city ? `, ${addr.city}` : ''}
              </p>

              {addr.street && (
                <p className="text-ink-700">{addr.street}</p>
              )}

              {addr.landmark && (
                <p className="text-ink-500">
                  Point de repère : {addr.landmark}
                </p>
              )}

              {addr.phone && (
                <div className="flex items-center gap-2 flex-wrap pt-2">
                  <a
                    href={`tel:${cleanTel(addr.phone)}`}
                    className="inline-flex items-center gap-1.5 text-ink-700 hover:text-berry-600"
                  >
                    <Phone className="h-3 w-3" />
                    {addr.phone}
                  </a>
                  <a
                    href={`https://wa.me/${toWhatsAppNumber(addr.phone)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-md bg-success-50 px-2 py-0.5 text-xs font-medium text-success-700 hover:bg-success-100"
                  >
                    <MessageCircle className="h-3 w-3" />
                    WhatsApp
                  </a>
                </div>
              )}

              {mapsUrl && (
                <div className="pt-2">
                  <a
                    href={mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-cream-300 bg-white px-3 py-1.5 text-xs font-medium text-berry-600 hover:border-berry-300 hover:bg-berry-50 transition-colors"
                  >
                    <MapPin className="h-3.5 w-3.5" />
                    Ouvrir dans Google Maps
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              )}
            </>
          ) : (
            <p className="text-ink-400">Adresse non renseignée</p>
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
              className="flex justify-between gap-4 py-2 border-b border-cream-300 last:border-0"
            >
              <div className="flex-1">
                <p className="font-medium text-ink-900">
                  {it.product_name}
                </p>
                <p className="text-sm text-ink-500">
                  {it.quantity} × {it.unit_price.toLocaleString('fr-FR')}{' '}
                  FCFA
                </p>
                {it.notes && (
                  <p className="text-xs text-amber-700 mt-1 bg-amber-50 px-2 py-1 rounded inline-block">
                    📝 {it.notes}
                  </p>
                )}
              </div>
              <p className="font-medium text-ink-900 shrink-0">
                {it.line_total.toLocaleString('fr-FR')} FCFA
              </p>
            </div>
          ))}

          <div className="pt-3 space-y-1 text-sm">
            <div className="flex justify-between text-ink-500">
              <span>Sous-total</span>
              <span>{order.subtotal.toLocaleString('fr-FR')} FCFA</span>
            </div>
            {order.delivery_fee > 0 && (
              <div className="flex justify-between text-ink-500">
                <span>Livraison</span>
                <span>
                  {order.delivery_fee.toLocaleString('fr-FR')} FCFA
                </span>
              </div>
            )}
            <div className="flex justify-between font-bold text-base pt-2 border-t border-cream-300">
              <span className="text-ink-900">Total client</span>
              <span className="text-ink-900">
                {order.total.toLocaleString('fr-FR')} FCFA
              </span>
            </div>
            {order.commission_amount && (
              <div className="mt-3 pt-3 border-t border-cream-300 space-y-1 text-xs">
                <div className="flex justify-between text-ink-500">
                  <span>
                    Commission K&apos;Dolcia ({order.commission_rate}%)
                  </span>
                  <span>
                    -{order.commission_amount.toLocaleString('fr-FR')} FCFA
                  </span>
                </div>
                <div className="flex justify-between font-semibold text-berry-700">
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
            <p className="text-sm text-ink-700 whitespace-pre-line">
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
                <div className="w-2 h-2 rounded-full bg-berry-500 mt-1.5 shrink-0" />
                <div>
                  <p className="font-medium text-ink-900">
                    {statusLabels[h.to_status] ?? h.to_status}
                  </p>
                  <p className="text-xs text-ink-400">
                    {new Date(h.created_at).toLocaleString('fr-FR')}
                  </p>
                  {h.notes && (
                    <p className="text-ink-500 mt-0.5">{h.notes}</p>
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