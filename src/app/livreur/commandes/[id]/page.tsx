// src/app/livreur/commandes/[id]/page.tsx

import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { io } from 'next/cache'
import {
  ArrowLeft,
  MapPin,
  Phone,
  MessageCircle,
  User,
  Store,
  Truck,
  KeyRound,
  ExternalLink,
  CheckCircle2,
  Clock,
  PackageCheck,
} from 'lucide-react'
import { getCurrentDriver } from '@/lib/drivers/current'
import { createAdminClient } from '@/lib/supabase/admin'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Alert } from '@/components/ui/alert'
import { ValidateOtpForm } from '@/components/orders/validate-otp-form'
import { StartDeliveryButton } from '@/components/drivers/start-delivery-button'
import { DriverOrderResponseButtons } from '@/components/drivers/driver-order-response-buttons'

export const metadata: Metadata = { title: 'Course' }
export const instant = false

// Libellés orientés livreur
const DRIVER_STATUS_LABELS: Record<string, string> = {
  accepted: 'En attente de préparation',
  preparing: 'En préparation',
  ready_for_pickup: 'Prête (retrait)',
  awaiting_delivery: 'Prête à récupérer',
  in_delivery: 'En cours de livraison',
  delivered: 'Livrée',
  completed: 'Terminée',
  cancelled: 'Annulée',
  refused: 'Refusée',
}

function cleanTel(p: string) {
  return p.replace(/[^\d+]/g, '')
}

function toWhatsAppNumber(p: string) {
  const digits = p.replace(/\D/g, '')
  if (digits.startsWith('223')) return digits
  if (digits.length === 8) return `223${digits}`
  return digits
}

// Frise d'état visible par le livreur
function OrderProgress({ status }: { status: string }) {
  const steps = [
    { key: 'accepted', label: 'Acceptée' },
    { key: 'preparing', label: 'En préparation' },
    { key: 'awaiting_delivery', label: 'Prête à récupérer' },
    { key: 'in_delivery', label: 'En cours de livraison' },
  ]

  const mapIndex = (s: string) => {
    if (s === 'ready_for_pickup') return 2
    return ['accepted', 'preparing', 'awaiting_delivery', 'in_delivery'].indexOf(
      s
    )
  }

  const idx = mapIndex(status)

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <PackageCheck className="h-4 w-4 text-berry-600" />
          État de la commande
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ol className="flex items-start justify-between gap-2 text-xs">
          {steps.map((s, i) => {
            const done = idx >= i
            return (
              <li
                key={s.key}
                className="flex-1 flex flex-col items-center gap-1 text-center"
              >
                <div
                  className={`h-6 w-6 rounded-full flex items-center justify-center text-[10px] font-bold ${
                    done
                      ? 'bg-berry-600 text-white'
                      : 'bg-cream-200 text-ink-400'
                  }`}
                >
                  {i + 1}
                </div>
                <span
                  className={
                    done ? 'text-ink-800 font-medium' : 'text-ink-400'
                  }
                >
                  {s.label}
                </span>
              </li>
            )
          })}
        </ol>
      </CardContent>
    </Card>
  )
}

export default async function DriverOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  await io()
  const { id } = await params

  const driver = await getCurrentDriver()
  if (!driver) redirect('/')

  const admin = createAdminClient()
  const { data: order } = await admin
    .from('orders')
    .select(
      `
      id, order_number, status, delivery_mode, total, subtotal, delivery_fee,
      payment_method, payment_status, client_notes, created_at, delivered_at,
      client_id, driver_id, driver_accepted_at, driver_refused_at, driver_refusal_reason,
      delivery_address,
      stores ( name, phone, district, city, address_text ),
      order_items ( id, product_name, quantity, unit_price, line_total, notes )
    `
    )
    .eq('id', id)
    .maybeSingle()

  if (!order || order.driver_id !== driver.id) notFound()

  const { data: client } = await admin
    .from('user_profiles')
    .select('first_name, last_name, phone, email')
    .eq('id', order.client_id)
    .maybeSingle()

  const addr: any = order.delivery_address
  const store: any = order.stores
  const items = order.order_items ?? []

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
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(fullAddress)}`
      : null

  const clientName =
    [client?.first_name, client?.last_name].filter(Boolean).join(' ') ||
    client?.email ||
    'Client'

  const isAccepted = Boolean(order.driver_accepted_at)

  const canStartDelivery =
    isAccepted &&
    (order.status === 'awaiting_delivery' ||
      order.status === 'ready_for_pickup')

  const canValidateOtp =
    isAccepted &&
    ['ready_for_pickup', 'awaiting_delivery', 'in_delivery'].includes(
      order.status
    )

  return (
    <div className="mx-auto max-w-3xl px-4 pt-[calc(2rem+env(safe-area-inset-top))] pb-8 space-y-6">
      <Link
        href="/livreur"
        className="inline-flex items-center gap-1 text-sm text-berry-600 hover:underline"
      >
        <ArrowLeft className="h-4 w-4" />
        Retour à mes courses
      </Link>

      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-ink-900">
            {order.order_number}
          </h1>
          <p className="text-sm text-ink-500">
            {new Date(order.created_at).toLocaleString('fr-FR')}
          </p>
        </div>
        {isAccepted ? (
          <Badge variant="info">
            {DRIVER_STATUS_LABELS[order.status] ?? order.status}
          </Badge>
        ) : (
          <Badge variant="warning">À accepter</Badge>
        )}
      </div>

      {/* Frise d'état */}
      <OrderProgress status={order.status} />

      {/* ===== Acceptation / Refus de la course ===== */}
      {!isAccepted && (
        <Card className="border-warning-300 ring-1 ring-warning-100">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Clock className="h-4 w-4 text-warning-600" />
              Nouvelle course assignée
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-ink-600">
              Acceptez cette course pour pouvoir démarrer la livraison. Si
              vous refusez, elle sera retirée de votre liste et réassignée
              si possible.
            </p>
            <DriverOrderResponseButtons orderId={order.id} />
          </CardContent>
        </Card>
      )}

      {/* ===== Bandeaux selon l'état de la commande ===== */}
      {isAccepted && order.status === 'accepted' && (
        <Alert variant="info">
          La boutique a accepté votre course. Elle n’a pas encore commencé la
          préparation.
        </Alert>
      )}

      {isAccepted && order.status === 'preparing' && (
        <Alert variant="warning">
          La boutique prépare votre commande. Vous pourrez démarrer la
          livraison dès qu’elle sera prête.
        </Alert>
      )}

      {isAccepted &&
        (order.status === 'awaiting_delivery' ||
          order.status === 'ready_for_pickup') && (
          <Alert variant="success">
            Commande prête ! Vous pouvez récupérer le colis et démarrer la
            livraison.
          </Alert>
        )}

      {isAccepted && order.status === 'in_delivery' && (
        <Alert variant="info">
          Vous êtes en route. Validez la remise avec le code OTP du client.
        </Alert>
      )}

      {/* Action : démarrer la livraison */}
      {canStartDelivery && (
        <Card className="border-berry-300">
          <CardContent className="pt-6 flex items-center justify-between gap-4 flex-wrap">
            <div>
              <p className="font-medium text-ink-900">
                Prêt à récupérer la commande ?
              </p>
              <p className="text-xs text-ink-500">
                Prévenez le client que vous êtes en route.
              </p>
            </div>
            <StartDeliveryButton orderId={order.id} />
          </CardContent>
        </Card>
      )}

      {/* Validation OTP */}
      {canValidateOtp && (
        <Card className="border-berry-300 ring-1 ring-berry-100">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-berry-600" />
              Valider la remise avec le code client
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

      {order.status === 'delivered' && (
        <Alert variant="success">
          <CheckCircle2 className="h-4 w-4" />
          Cette commande a été livrée avec succès
          {order.delivered_at &&
            ` le ${new Date(order.delivered_at).toLocaleString('fr-FR')}`}
          .
        </Alert>
      )}

      {/* Client */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <User className="h-4 w-4 text-berry-600" />
            Client
          </CardTitle>
        </CardHeader>
        <CardContent className="text-sm space-y-2">
          <p className="font-medium text-ink-900">{clientName}</p>
          {client?.phone && (
            <div className="flex items-center gap-2 flex-wrap">
              <a
                href={`tel:${cleanTel(client.phone)}`}
                className="inline-flex items-center gap-1.5 text-ink-700 hover:text-berry-600 font-medium"
              >
                <Phone className="h-3.5 w-3.5" />
                {client.phone}
              </a>
              <a
                href={`https://wa.me/${toWhatsAppNumber(client.phone)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-md bg-success-50 px-2 py-1 text-xs font-medium text-success-700 hover:bg-success-100"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                WhatsApp
              </a>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Adresse */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Truck className="h-4 w-4 text-berry-600" />
            Adresse de livraison
          </CardTitle>
        </CardHeader>
        <CardContent className="text-sm space-y-2">
          {addr ? (
            <>
              {addr.label && (
                <p className="font-medium text-ink-900">{addr.label}</p>
              )}
              <p className="text-ink-700">
                {[addr.district, addr.city].filter(Boolean).join(', ')}
              </p>
              {addr.street && <p className="text-ink-700">{addr.street}</p>}
              {addr.landmark && (
                <p className="text-ink-600 text-xs">
                  Point de repère : {addr.landmark}
                </p>
              )}
              {addr.phone && (
                <a
                  href={`tel:${cleanTel(addr.phone)}`}
                  className="inline-flex items-center gap-1.5 text-berry-600 font-medium pt-1"
                >
                  <Phone className="h-3.5 w-3.5" />
                  {addr.phone}
                </a>
              )}
              {mapsUrl && (
                <div className="pt-2">
                  <a
                    href={mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-berry-600 px-3 py-2 text-xs font-medium text-white hover:bg-berry-700"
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

      {/* Boutique */}
      {store && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Store className="h-4 w-4 text-berry-600" />
              Boutique
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm space-y-1">
            <p className="font-medium text-ink-900">{store.name}</p>
            <p className="text-ink-600">
              {[store.district, store.city].filter(Boolean).join(', ')}
            </p>
            {store.address_text && (
              <p className="text-ink-600">{store.address_text}</p>
            )}
            {store.phone && (
              <a
                href={`tel:${cleanTel(store.phone)}`}
                className="inline-flex items-center gap-1.5 text-berry-600 font-medium"
              >
                <Phone className="h-3.5 w-3.5" />
                {store.phone}
              </a>
            )}
          </CardContent>
        </Card>
      )}

      {/* Articles */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Articles ({items.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          {items.map((it: any) => (
            <div key={it.id} className="flex justify-between">
              <span>
                {it.product_name} × {it.quantity}
              </span>
              <span className="font-medium">
                {it.line_total.toLocaleString('fr-FR')} F
              </span>
            </div>
          ))}
          <div className="flex justify-between pt-2 border-t border-cream-300 font-bold">
            <span>Total à encaisser</span>
            <span>{order.total.toLocaleString('fr-FR')} F</span>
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
    </div>
  )
}