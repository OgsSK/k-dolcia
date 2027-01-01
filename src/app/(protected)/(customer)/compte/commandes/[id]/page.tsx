// src/app/(protected)/(customer)/compte/commandes/[id]/page.tsx

import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { io } from 'next/cache'
import { Star, MapPin, Phone } from 'lucide-react'
import { createClient, getCurrentUser } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Alert } from '@/components/ui/alert'
import { CopyButton } from '@/components/ui/copy-button'
import { RefundRequestForm } from '@/components/refunds/refund-request-form'
import { ClientRefundPanel } from '@/components/refunds/client-refund-panel'
import { PaymentInstructions } from '@/components/orders/payment-instructions'
import { CancelOrderButton } from '@/components/orders/cancel-order-button'
import { ReviewSection } from '@/components/reviews/reviews-section'
import { PickupInfoCard } from '@/components/account/pickup-info-card'
import { DeliveryOtpCard } from '@/components/orders/delivery-otp-card'
import { OrderRealtimeRefresher } from '@/components/orders/order-realtime-refresher'
import { fetchRefundWithMessages } from '@/lib/refunds-helpers'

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
  awaiting_payment: 'En attente de paiement',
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
  awaiting_payment: 'warning',
}

const CANCELLABLE_STATUSES = ['pending_confirmation', 'awaiting_payment']

const REFUND_ELIGIBLE_STATUSES = [
  'delivered',
  'completed',
  'refused',
  'cancelled',
]

const OTP_VISIBLE_STATUSES = [
  'accepted',
  'preparing',
  'ready_for_pickup',
  'awaiting_delivery',
  'in_delivery',
]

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
  const user = await getCurrentUser()
  if (!user) redirect('/connexion')

  const [userProfileRes, orderRes, historyRes] = await Promise.all([
    supabase
      .from('user_profiles')
      .select('phone')
      .eq('id', user.id)
      .maybeSingle(),
    createAdminClient()
      .from('orders')
      .select(
        `
        *,
        payment_method, payment_status, payment_reference,
        payment_sender_phone, payment_sender_name, payment_proof_url,
        stores (
          name, slug, phone, whatsapp_phone,
          address_text, city, district, landmark,
          mobile_money_number, online_payment_instructions,
          mobile_money_provider, mobile_money_provider_label
        ),
        order_items ( * )
      `
      )
      .eq('id', id)
      .eq('client_id', user.id)
      .maybeSingle(),
    supabase
      .from('order_status_history')
      .select('to_status, notes, created_at')
      .eq('order_id', id)
      .order('created_at', { ascending: true }),
  ])

  const userProfile = userProfileRes.data
  const order = orderRes.data
  const rawHistory = historyRes.data ?? []

  if (!order) notFound()

  const { data: existingReview } = await supabase
    .from('reviews')
    .select(
      'id, rating, comment, aspects, is_anonymous, author_name, created_at, is_verified, product_id'
    )
    .eq('order_id', id)
    .eq('client_id', user.id)
    .maybeSingle()

  const canReview =
    (order.status === 'delivered' || order.status === 'completed') &&
    !existingReview

  const canCancel = CANCELLABLE_STATUSES.includes(order.status)
  const refundEligible = REFUND_ELIGIBLE_STATUSES.includes(order.status)

  const refundData = await fetchRefundWithMessages(order.id)

  const store: any = order.stores
  const items = order.order_items ?? []
  const firstProductName = items[0]?.product_name ?? undefined

  // Déduplication historique (fusion si 2 events identiques à < 2 s)
  const history: any[] = []
  for (const h of rawHistory) {
    const last = history[history.length - 1]
    if (
      last &&
      last.to_status === h.to_status &&
      Math.abs(
        new Date(h.created_at).getTime() -
          new Date(last.created_at).getTime()
      ) < 2000
    ) {
      if (!last.notes && h.notes) {
        history[history.length - 1] = { ...last, notes: h.notes }
      }
      continue
    }
    history.push(h)
  }

  const addr: any = order.delivery_address
  const mapQuery =
    addr?.latitude != null && addr?.longitude != null
      ? `${addr.latitude},${addr.longitude}`
      : addr
      ? [addr.street, addr.district, addr.city]
          .filter(Boolean)
          .join(', ')
      : ''

  // ✅ Affiche la carte OTP dès que la commande est dans un statut éligible,
  // même si le code n'a pas encore été généré (le client pourra le générer).
  const showOtp = OTP_VISIBLE_STATUSES.includes(order.status)

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 space-y-6">
      {/* ✅ Temps réel : bascule automatiquement dès que l'admin
          valide / refuse le paiement (ou tout autre changement de statut). */}
      <OrderRealtimeRefresher orderId={order.id} />

      {isNew && (
        <Alert variant="success">
          ✅ Commande confirmée ! Le vendeur va l&apos;accepter sous peu.
        </Alert>
      )}

      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink-900 flex items-center gap-2 flex-wrap">
            Commande {order.order_number}
            <CopyButton value={order.order_number} label="Copier" />
          </h1>
          <p className="text-sm text-ink-500 mt-1">
            Passée le {new Date(order.created_at).toLocaleString('fr-FR')}
          </p>
        </div>
        <Badge variant={statusVariants[order.status] ?? 'default'}>
          {statusLabels[order.status] ?? order.status}
        </Badge>
      </div>

      {/* ===== Code OTP de retrait / livraison ===== */}
      {showOtp && (
        <DeliveryOtpCard
          orderId={order.id}
          otp={order.delivery_otp ?? null}
          isPickup={order.delivery_mode === 'click_and_collect'}
          canRegenerate={true}
        />
      )}

      {canCancel && (
        <div className="rounded-lg border border-cream-300 bg-white p-4">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div className="text-sm">
              <p className="font-medium text-ink-900">
                Vous pouvez encore annuler
              </p>
              <p className="text-ink-500 mt-0.5">
                Tant que la boutique n&apos;a pas commencé la préparation,
                vous pouvez annuler votre commande.
              </p>
            </div>
            <CancelOrderButton orderId={order.id} />
          </div>
        </div>
      )}

      {order.status === 'awaiting_payment' && (
        <PaymentInstructions
          orderId={order.id}
          orderNumber={order.order_number}
          amount={order.total}
          recipientNumber={store?.mobile_money_number ?? null}
          instructions={store?.online_payment_instructions ?? null}
          existingReference={order.payment_reference ?? null}
          existingSenderPhone={order.payment_sender_phone ?? null}
          existingSenderName={order.payment_sender_name ?? null}
          existingProofUrl={order.payment_proof_url ?? null}
          clientPhone={userProfile?.phone ?? null}
          provider={store?.mobile_money_provider ?? null}
          providerLabel={store?.mobile_money_provider_label ?? null}
        />
      )}

      {canReview && (
        <div className="flex justify-end">
          <Button asChild>
            <Link href={`/compte/commandes/${id}/avis`}>
              <Star className="h-4 w-4" />
              Laisser un avis
            </Link>
          </Button>
        </div>
      )}

      {existingReview && (
        <ReviewSection
          orderId={order.id}
          storeId={order.store_id}
          productId={existingReview.product_id ?? null}
          productName={firstProductName}
          review={existingReview as any}
        />
      )}

      {refundData ? (
        <ClientRefundPanel
          refund={refundData.refund}
          orderId={order.id}
          messages={refundData.messages}
        />
      ) : refundEligible ? (
        <div className="flex justify-end">
          <RefundRequestForm orderId={order.id} orderTotal={order.total} />
        </div>
      ) : null}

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
          <div className="flex justify-between pt-2 border-t border-cream-300">
            <span className="text-ink-500">Sous-total</span>
            <span>{order.subtotal.toLocaleString('fr-FR')} FCFA</span>
          </div>
          {order.delivery_fee > 0 && (
            <div className="flex justify-between">
              <span className="text-ink-500">Livraison</span>
              <span>{order.delivery_fee.toLocaleString('fr-FR')} FCFA</span>
            </div>
          )}
          <div className="flex justify-between pt-2 border-t border-cream-300 font-bold">
            <span>Total</span>
            <span>{order.total.toLocaleString('fr-FR')} FCFA</span>
          </div>
        </CardContent>
      </Card>

      {order.delivery_mode === 'click_and_collect' && store ? (
        <PickupInfoCard
          orderNumber={order.order_number}
          status={order.status}
          store={{
            name: store.name,
            phone: store.phone ?? null,
            whatsapp_phone: store.whatsapp_phone ?? null,
            address_text: store.address_text ?? null,
            city: store.city ?? null,
            district: store.district ?? null,
            landmark: store.landmark ?? null,
          }}
        />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <MapPin className="h-4 w-4 text-berry-600" />
              Livraison
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm space-y-2">
            {addr ? (
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <p className="font-medium text-ink-900">{addr.label}</p>
                  <CopyButton
                    value={[
                      addr.label,
                      addr.street,
                      addr.district,
                      addr.city,
                    ]
                      .filter(Boolean)
                      .join(', ')}
                    label="Copier l'adresse"
                  />
                </div>
                <p className="text-ink-700">
                  {addr.district}, {addr.city}
                </p>
                {addr.street && (
                  <p className="text-ink-700">{addr.street}</p>
                )}
                {addr.landmark && (
                  <p className="text-ink-600">
                    Point de repère : {addr.landmark}
                  </p>
                )}
                {addr.phone && (
                  <p className="flex items-center gap-1.5 text-ink-700">
                    <Phone className="h-3.5 w-3.5 text-berry-600" />
                    <a
                      href={`tel:${addr.phone.replace(/\s/g, '')}`}
                      className="font-medium hover:text-berry-600 hover:underline"
                    >
                      {addr.phone}
                    </a>
                    <CopyButton value={addr.phone} label="Copier" />
                  </p>
                )}

                {mapQuery && (
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-berry-600 hover:underline font-medium pt-1"
                  >
                    <MapPin className="h-3.5 w-3.5" />
                    Ouvrir dans Google Maps
                  </a>
                )}
              </div>
            ) : (
              <p className="text-ink-400">Adresse non renseignée</p>
            )}
          </CardContent>
        </Card>
      )}

      {history.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Historique</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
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
                    <p className="text-ink-600 mt-0.5">{h.notes}</p>
                  )}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <div className="flex gap-3">
        <Link
          href="/compte/commandes"
          className="text-sm text-berry-600 hover:underline"
        >
          ← Retour à mes commandes
        </Link>
      </div>
    </div>
  )
}