// src/components/checkout/checkout-form.tsx

'use client'

import { useActionState, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import {
  Store as StoreIcon,
  Truck,
  Banknote,
  Smartphone,
  Info,
  Loader2,
  AlertCircle,
  Tag,
  Check as CheckIcon,
  X as XIcon,
  Zap,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent } from '@/components/ui/card'
import { Alert } from '@/components/ui/alert'
import {
  submitCheckoutAction,
  type OrderState,
} from '@/actions/orders'
import { validatePromoCodeAction } from '@/actions/promotions'
import { PAYMENT_COPY } from '@/lib/payment/copy'
import type { PromotionCalculation } from '@/lib/promotions'

interface StoreInfo {
  name: string
  slug: string
  accepts_pickup: boolean
  accepts_delivery: boolean
  accepts_cash_on_delivery: boolean
  accepts_online_payment: boolean
  mobile_money_number: string | null
  mobile_money_provider: string | null
  mobile_money_provider_label: string | null
}

export interface CheckoutOptionSnapshot {
  group_id: string
  group_name: string
  option_id: string
  option_name: string
  price_delta: number
}

interface Item {
  id: string
  name: string
  quantity: number
  unit_price: number
  image_url: string | null
  notes: string | null
  selected_options?: CheckoutOptionSnapshot[] | null
}

interface Address {
  id: string
  label: string
  city: string
  district: string
  street: string | null
  landmark: string | null
  phone: string | null
}

interface Zone {
  id: string
  name: string
  fee: number
  min_order_amount: number | null
  estimated_minutes: number | null
}

interface Props {
  storeId: string
  store: StoreInfo
  items: Item[]
  subtotal: number
  /** Remise auto totale (promos auto actives). 0 si aucune. */
  autoDiscountTotal?: number
  /** Label court pour l'affichage, ex "-20%" ou "2 promos" */
  autoDiscountLabel?: string | null
  addresses: Address[]
  zones: Zone[]
}

type DeliveryMode = 'click_and_collect' | 'seller_delivery'
type PaymentMethod = 'cash_on_delivery' | 'online_transfer'

export function CheckoutForm({
  storeId,
  store,
  items,
  subtotal,
  autoDiscountTotal = 0,
  autoDiscountLabel = null,
  addresses,
  zones,
}: Props) {
  const [state, formAction, pending] = useActionState<OrderState, FormData>(
    submitCheckoutAction,
    null
  )

  const [deliveryMode, setDeliveryMode] = useState<DeliveryMode>(
    store.accepts_pickup ? 'click_and_collect' : 'seller_delivery'
  )
  const [addressId, setAddressId] = useState<string>(addresses[0]?.id ?? '')
  const [zoneId, setZoneId] = useState<string>(() =>
    zones.length === 1 ? zones[0].id : ''
  )
  const [noZoneMatch, setNoZoneMatch] = useState(false)

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(
    store.accepts_cash_on_delivery ? 'cash_on_delivery' : 'online_transfer'
  )
  const [clientNotes, setClientNotes] = useState('')

  useEffect(() => {
    if (addresses.length === 0) return
    const stillValid = addresses.some((a) => a.id === addressId)
    if (!addressId || !stillValid) {
      setAddressId(addresses[0].id)
    }
  }, [addresses, addressId])

  useEffect(() => {
    if (zones.length === 0 || noZoneMatch) return
    const exists = zones.some((z) => z.id === zoneId)
    if (zoneId && !exists) {
      setZoneId(zones.length === 1 ? zones[0].id : '')
    }
  }, [zones, zoneId, noZoneMatch])

  const [promoCode, setPromoCode] = useState('')
  const [promoResult, setPromoResult] = useState<PromotionCalculation | null>(
    null
  )
  const [promoLoading, setPromoLoading] = useState(false)
  const [promoError, setPromoError] = useState<string | null>(null)
  const [lastCheckedCode, setLastCheckedCode] = useState<string | null>(null)

  const selectedAddress = addresses.find((a) => a.id === addressId)

  const deliveryModeValid = useMemo(() => {
    if (deliveryMode === 'click_and_collect') return store.accepts_pickup
    const hasValidZone = zones.some((z) => z.id === zoneId)
    return (
      store.accepts_delivery &&
      zones.length > 0 &&
      addresses.length > 0 &&
      Boolean(addressId) &&
      hasValidZone &&
      !noZoneMatch
    )
  }, [
    deliveryMode,
    store.accepts_pickup,
    store.accepts_delivery,
    zones,
    addresses.length,
    addressId,
    zoneId,
    noZoneMatch,
  ])

  const selectedZone = zones.find((z) => z.id === zoneId)
  const deliveryFee =
    deliveryMode === 'seller_delivery' && zoneId && !noZoneMatch
      ? (selectedZone?.fee ?? 0)
      : 0

  const finalDeliveryFee =
    promoResult?.valid && promoResult.free_delivery ? 0 : deliveryFee

  // 🎯 No cumul : si code promo valide → code seul ; sinon → promo auto
  const codeDiscountAmount =
    promoResult?.valid && !promoResult.free_delivery
      ? promoResult.discount_amount
      : 0
  const effectiveDiscount = promoResult?.valid
    ? codeDiscountAmount
    : autoDiscountTotal

  const total = subtotal + finalDeliveryFee - effectiveDiscount

  const zoneBelowMin =
    deliveryMode === 'seller_delivery' &&
    !noZoneMatch &&
    selectedZone?.min_order_amount != null &&
    subtotal < selectedZone.min_order_amount

  const canSubmit =
    deliveryModeValid &&
    !zoneBelowMin &&
    !pending &&
    (paymentMethod === 'cash_on_delivery'
      ? store.accepts_cash_on_delivery
      : store.accepts_online_payment)

  function handleZoneSelect(id: string) {
    setZoneId(id)
    setNoZoneMatch(false)
  }

  function handleNotInList() {
    setZoneId('')
    setNoZoneMatch(true)
  }

  function handleCancelNotInList() {
    setNoZoneMatch(false)
    if (zones.length === 1) setZoneId(zones[0].id)
  }

  function handleAddressChange(newId: string) {
    setAddressId(newId)
    if (noZoneMatch) {
      setNoZoneMatch(false)
      if (zones.length === 1) setZoneId(zones[0].id)
    }
  }

  async function checkPromoCode() {
    const code = promoCode.trim().toUpperCase()
    if (!code) {
      setPromoResult(null)
      setPromoError(null)
      setLastCheckedCode(null)
      return
    }
    if (code === lastCheckedCode && promoResult) return

    setPromoLoading(true)
    setPromoError(null)
    try {
      const res = await validatePromoCodeAction({
        code,
        storeId,
        subtotal,
        deliveryFee,
      })
      if (res.valid) {
        setPromoResult(res)
        setLastCheckedCode(code)
      } else {
        setPromoResult(null)
        setPromoError(res.reason ?? 'Code invalide')
        setLastCheckedCode(null)
      }
    } catch {
      setPromoError('Erreur lors de la vérification')
    } finally {
      setPromoLoading(false)
    }
  }

  function clearPromo() {
    setPromoCode('')
    setPromoResult(null)
    setPromoError(null)
    setLastCheckedCode(null)
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 lg:px-8 space-y-6">
      <div>
        <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-ink-900 tracking-tight">
          Finaliser ma commande
        </h1>
        <p className="text-sm text-ink-500 mt-1">
          Vérifiez votre panier, choisissez la livraison et le mode de paiement.
        </p>
      </div>

      <form
        action={formAction}
        className="grid gap-6 lg:grid-cols-[1fr_360px]"
      >
        <input type="hidden" name="deliveryZoneId" value={zoneId} />

        <div className="space-y-6">
          <Card>
            <CardContent className="p-5 space-y-3">
              <div className="flex items-center justify-between">
                <p className="font-medium text-ink-900">
                  {items.length} article{items.length > 1 ? 's' : ''} chez{' '}
                  <Link
                    href={`/boutiques/${store.slug}`}
                    className="text-berry-600 hover:underline"
                  >
                    {store.name}
                  </Link>
                </p>
                <Link
                  href="/panier"
                  className="text-xs text-berry-600 hover:underline"
                >
                  Modifier
                </Link>
              </div>

              <div className="divide-y divide-cream-200">
                {items.map((it) => {
                  const opts = it.selected_options ?? []
                  return (
                    <div
                      key={it.id}
                      className="flex gap-3 py-3 first:pt-0 last:pb-0"
                    >
                      {it.image_url && (
                        <img
                          src={it.image_url}
                          alt={it.name}
                          className="h-14 w-14 rounded-lg object-cover shrink-0"
                        />
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-ink-900 truncate">
                          {it.name}
                        </p>
                        {opts.length > 0 && (
                          <ul className="mt-0.5 space-y-0.5">
                            {opts.map((o) => (
                              <li
                                key={`${o.group_id}:${o.option_id}`}
                                className="text-xs text-ink-500"
                              >
                                {o.group_name} : {o.option_name}
                                {o.price_delta > 0 && (
                                  <span className="text-berry-700 font-medium">
                                    {' '}
                                    (+
                                    {o.price_delta.toLocaleString('fr-FR')} F)
                                  </span>
                                )}
                              </li>
                            ))}
                          </ul>
                        )}
                        <p className="text-xs text-ink-500 mt-1">
                          × {it.quantity} ·{' '}
                          {it.unit_price.toLocaleString('fr-FR')} F
                        </p>
                        {it.notes && (
                          <p className="text-xs text-ink-500 mt-1 italic">
                            « {it.notes} »
                          </p>
                        )}
                      </div>
                      <p className="text-sm font-medium text-ink-900 shrink-0 tabular-nums">
                        {(it.unit_price * it.quantity).toLocaleString('fr-FR')} F
                      </p>
                    </div>
                  )
                })}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5 space-y-4">
              <p className="font-medium text-ink-900">
                Mode de récupération
              </p>

              <div className="grid gap-3 sm:grid-cols-2">
                <label
                  className={`flex items-start gap-3 rounded-lg border p-3 cursor-pointer transition-colors ${
                    !store.accepts_pickup
                      ? 'opacity-50 cursor-not-allowed border-cream-200 bg-cream-50'
                      : deliveryMode === 'click_and_collect'
                      ? 'border-berry-600 bg-berry-50'
                      : 'border-cream-300 bg-white hover:border-berry-300'
                  }`}
                >
                  <input
                    type="radio"
                    name="deliveryMode"
                    value="click_and_collect"
                    checked={deliveryMode === 'click_and_collect'}
                    onChange={() => setDeliveryMode('click_and_collect')}
                    disabled={!store.accepts_pickup}
                    className="mt-1 h-4 w-4 text-berry-600"
                  />
                  <div>
                    <p className="text-sm font-medium text-ink-900 flex items-center gap-1.5">
                      <StoreIcon className="h-3.5 w-3.5 text-berry-600" />
                      Retrait en boutique
                    </p>
                    <p className="text-xs text-ink-500 mt-0.5">
                      Gratuit · Vous récupérez sur place
                    </p>
                  </div>
                </label>

                <label
                  className={`flex items-start gap-3 rounded-lg border p-3 cursor-pointer transition-colors ${
                    !store.accepts_delivery || zones.length === 0
                      ? 'opacity-50 cursor-not-allowed border-cream-200 bg-cream-50'
                      : deliveryMode === 'seller_delivery'
                      ? 'border-berry-600 bg-berry-50'
                      : 'border-cream-300 bg-white hover:border-berry-300'
                  }`}
                >
                  <input
                    type="radio"
                    name="deliveryMode"
                    value="seller_delivery"
                    checked={deliveryMode === 'seller_delivery'}
                    onChange={() => setDeliveryMode('seller_delivery')}
                    disabled={!store.accepts_delivery || zones.length === 0}
                    className="mt-1 h-4 w-4 text-berry-600"
                  />
                  <div>
                    <p className="text-sm font-medium text-ink-900 flex items-center gap-1.5">
                      <Truck className="h-3.5 w-3.5 text-berry-600" />
                      Livraison
                    </p>
                    <p className="text-xs text-ink-500 mt-0.5">
                      {store.accepts_delivery
                        ? zones.length > 0
                          ? `Frais selon la zone`
                          : 'Zones non configurées par la boutique'
                        : 'Non disponible pour cette boutique'}
                    </p>
                  </div>
                </label>
              </div>

              {deliveryMode === 'seller_delivery' && (
                <div className="space-y-4 pt-2 border-t border-cream-200">
                  <div className="space-y-1.5">
                    <Label htmlFor="addressId" className="text-sm">
                      Adresse de livraison *
                    </Label>
                    {addresses.length === 0 ? (
                      <div className="rounded-lg border border-warning-200 bg-warning-50 p-3 text-sm text-warning-800">
                        Vous n&apos;avez pas encore d&apos;adresse enregistrée.{' '}
                        <Link
                          href="/compte/adresses"
                          className="text-berry-600 hover:underline font-medium"
                        >
                          Ajouter une adresse
                        </Link>
                      </div>
                    ) : (
                      <select
                        id="addressId"
                        name="addressId"
                        value={addressId}
                        onChange={(e) => handleAddressChange(e.target.value)}
                        className="h-10 w-full rounded-md border border-cream-300 bg-white px-3 text-sm text-ink-900 focus:outline-none focus:ring-2 focus:ring-berry-500"
                      >
                        <option value="" disabled>
                          Choisir une adresse…
                        </option>
                        {addresses.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.label} — {a.district}, {a.city}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>

                  <div className="space-y-2">
                    <p className="text-sm font-medium text-ink-900">
                      Zone de livraison *
                    </p>

                    {selectedAddress?.district && zones.length > 0 && (
                      <p className="text-xs text-ink-500">
                        Votre adresse est à{' '}
                        <strong className="text-ink-900">
                          {selectedAddress.district}
                          {selectedAddress.city
                            ? `, ${selectedAddress.city}`
                            : ''}
                        </strong>
                        . Choisissez la zone correspondante ci-dessous.
                      </p>
                    )}

                    {zones.length === 0 ? (
                      <div className="rounded-lg border border-warning-200 bg-warning-50 p-3 text-sm text-warning-800">
                        Cette boutique n&apos;a pas encore configuré ses zones
                        de livraison.
                      </div>
                    ) : zones.length === 1 ? (
                      <div className="space-y-2">
                        <div className="rounded-lg border border-cream-300 bg-cream-50 p-3 flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-ink-900 truncate">
                              {zones[0].name}
                            </p>
                            <p className="text-xs text-ink-500 mt-0.5">
                              {noZoneMatch
                                ? 'Votre quartier ne correspond pas à cette zone'
                                : 'Seule zone de livraison de cette boutique'}
                            </p>
                          </div>
                          <span className="text-sm font-semibold text-ink-900 tabular-nums shrink-0">
                            {zones[0].fee.toLocaleString('fr-FR')} F
                          </span>
                        </div>
                        {!noZoneMatch ? (
                          <button
                            type="button"
                            onClick={handleNotInList}
                            className="text-xs underline text-ink-500 hover:text-berry-600"
                          >
                            Mon quartier n&apos;est pas {zones[0].name}
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={handleCancelNotInList}
                            className="text-xs underline text-berry-600 hover:text-berry-700 font-medium"
                          >
                            ← Finalement, je suis dans cette zone
                          </button>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {zones.map((z) => {
                          const selected = zoneId === z.id && !noZoneMatch
                          return (
                            <button
                              key={z.id}
                              type="button"
                              onClick={() => handleZoneSelect(z.id)}
                              className={`w-full flex items-center justify-between gap-3 p-3 rounded-lg border text-left transition-colors ${
                                selected
                                  ? 'border-berry-600 bg-berry-50'
                                  : 'border-cream-300 bg-white hover:border-berry-300'
                              }`}
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <span
                                  className={`h-4 w-4 rounded-full border-2 shrink-0 flex items-center justify-center ${
                                    selected
                                      ? 'border-berry-600 bg-berry-600'
                                      : 'border-ink-300 bg-white'
                                  }`}
                                >
                                  {selected && (
                                    <span className="h-1.5 w-1.5 rounded-full bg-white" />
                                  )}
                                </span>
                                <div className="min-w-0">
                                  <p className="text-sm font-medium text-ink-900 truncate">
                                    {z.name}
                                  </p>
                                  {z.estimated_minutes && (
                                    <p className="text-xs text-ink-500">
                                      ~{z.estimated_minutes} min
                                    </p>
                                  )}
                                </div>
                              </div>
                              <span className="text-sm font-semibold text-ink-900 tabular-nums shrink-0">
                                {z.fee.toLocaleString('fr-FR')} F
                              </span>
                            </button>
                          )
                        })}
                        {!noZoneMatch ? (
                          <button
                            type="button"
                            onClick={handleNotInList}
                            className="text-xs underline text-ink-500 hover:text-berry-600"
                          >
                            Mon quartier n&apos;est pas dans la liste
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={handleCancelNotInList}
                            className="text-xs underline text-berry-600 hover:text-berry-700 font-medium"
                          >
                            ← Choisir une zone finalement
                          </button>
                        )}
                      </div>
                    )}

                    {zoneBelowMin && selectedZone?.min_order_amount != null && (
                      <p className="text-xs text-warning-700">
                        ⚠ Montant minimum{' '}
                        {selectedZone.min_order_amount.toLocaleString('fr-FR')}{' '}
                        F pour cette zone.
                      </p>
                    )}

                    {noZoneMatch && (
                      <div className="rounded-lg border border-warning-200 bg-warning-50 p-3 text-sm text-warning-800">
                        <p className="font-medium flex items-center gap-1.5">
                          <AlertCircle className="h-4 w-4 shrink-0" />
                          Cette boutique ne livre pas à votre quartier
                        </p>
                        <p className="text-xs mt-1 text-warning-700">
                          Contactez la boutique pour un devis, ou utilisez une
                          autre adresse enregistrée dans votre compte.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5 space-y-4">
              <div>
                <p className="font-medium text-ink-900">
                  {PAYMENT_COPY.checkout.choice_title}
                </p>
                <p className="text-xs text-ink-500 mt-1">
                  {PAYMENT_COPY.checkout.pay_after_acceptance}
                </p>
              </div>

              <div className="space-y-3">
                {store.accepts_cash_on_delivery && (
                  <label
                    className={`flex items-start gap-3 rounded-lg border p-3 cursor-pointer transition-colors ${
                      paymentMethod === 'cash_on_delivery'
                        ? 'border-berry-600 bg-berry-50'
                        : 'border-cream-300 bg-white hover:border-berry-300'
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="cash_on_delivery"
                      checked={paymentMethod === 'cash_on_delivery'}
                      onChange={() => setPaymentMethod('cash_on_delivery')}
                      className="mt-1 h-4 w-4 text-berry-600"
                    />
                    <div>
                      <p className="text-sm font-medium text-ink-900 flex items-center gap-1.5">
                        <Banknote className="h-3.5 w-3.5 text-berry-600" />
                        {PAYMENT_COPY.labels.cash_on_delivery}
                      </p>
                      <p className="text-xs text-ink-500 mt-0.5">
                        {PAYMENT_COPY.descriptions.cash_on_delivery}
                      </p>
                    </div>
                  </label>
                )}

                {store.accepts_online_payment && (
                  <label
                    className={`flex items-start gap-3 rounded-lg border p-3 cursor-pointer transition-colors ${
                      paymentMethod === 'online_transfer'
                        ? 'border-berry-600 bg-berry-50'
                        : 'border-cream-300 bg-white hover:border-berry-300'
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="online_transfer"
                      checked={paymentMethod === 'online_transfer'}
                      onChange={() => setPaymentMethod('online_transfer')}
                      className="mt-1 h-4 w-4 text-berry-600"
                    />
                    <div>
                      <p className="text-sm font-medium text-ink-900 flex items-center gap-1.5">
                        <Smartphone className="h-3.5 w-3.5 text-berry-600" />
                        {PAYMENT_COPY.labels.online_transfer}
                      </p>
                      <p className="text-xs text-ink-500 mt-0.5">
                        {PAYMENT_COPY.descriptions.online_transfer}
                      </p>
                      {paymentMethod === 'online_transfer' && (
                        <div className="mt-2 rounded-md bg-white/70 border border-cream-300 px-2.5 py-1.5 text-xs text-ink-600 flex items-start gap-1.5">
                          <Info className="h-3 w-3 text-ink-400 shrink-0 mt-0.5" />
                          <span>
                            La boutique vous communiquera les instructions
                            après acceptation de votre commande.
                          </span>
                        </div>
                      )}
                    </div>
                  </label>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5 space-y-3">
              <p className="font-medium text-ink-900 flex items-center gap-2">
                <Tag className="h-4 w-4 text-berry-600" />
                Code promo
              </p>

              <div className="flex gap-2">
                <Input
                  value={promoCode}
                  onChange={(e) =>
                    setPromoCode(
                      e.target.value
                        .toUpperCase()
                        .replace(/[^A-Z0-9_-]/g, '')
                    )
                  }
                  onBlur={checkPromoCode}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      checkPromoCode()
                    }
                  }}
                  placeholder="Ex : LANCEMENT10"
                  maxLength={30}
                  style={{ fontFamily: 'monospace' }}
                  disabled={promoLoading}
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={checkPromoCode}
                  disabled={promoLoading || !promoCode.trim()}
                >
                  {promoLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    'Appliquer'
                  )}
                </Button>
              </div>

              <input
                type="hidden"
                name="promotionCode"
                value={promoResult?.valid ? promoCode : ''}
              />

              {promoError && (
                <Alert variant="danger">
                  <div className="flex items-center gap-2 text-sm">
                    <XIcon className="h-4 w-4 shrink-0" />
                    {promoError}
                  </div>
                </Alert>
              )}

              {promoResult?.valid && (
                <Alert variant="success">
                  <div className="flex items-center justify-between gap-3 flex-wrap text-sm">
                    <div className="flex items-center gap-2">
                      <CheckIcon className="h-4 w-4 shrink-0" />
                      <span>
                        <strong>{promoResult.code}</strong> appliqué —{' '}
                        {promoResult.free_delivery
                          ? 'Livraison offerte'
                          : `-${promoResult.discount_amount.toLocaleString(
                              'fr-FR'
                            )} F`}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={clearPromo}
                      className="text-xs underline hover:text-berry-600"
                    >
                      Retirer
                    </button>
                  </div>
                </Alert>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5 space-y-2">
              <Label htmlFor="clientNotes" className="text-sm">
                Notes pour la boutique (optionnel)
              </Label>
              <Textarea
                id="clientNotes"
                name="clientNotes"
                value={clientNotes}
                onChange={(e) => setClientNotes(e.target.value)}
                rows={3}
                maxLength={500}
                placeholder="Ex : Livrer après 18h, appeler avant d'arriver..."
              />
            </CardContent>
          </Card>

          {state && 'error' in state && (
            <Alert variant="danger">{state.error}</Alert>
          )}
        </div>

        <aside className="lg:sticky lg:top-24 h-fit space-y-4">
          <Card>
            <CardContent className="p-5 space-y-3">
              <p className="font-medium text-ink-900">Récapitulatif</p>

              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-ink-500">Sous-total</span>
                  <span className="text-ink-900 tabular-nums">
                    {subtotal.toLocaleString('fr-FR')} F
                  </span>
                </div>

                {/* Promo auto visible seulement si aucun code valide (no cumul) */}
                {!promoResult?.valid && autoDiscountTotal > 0 && (
                  <div className="flex justify-between text-success-700">
                    <span className="inline-flex items-center gap-1">
                      <Zap className="h-3.5 w-3.5" />
                      Promo auto
                      {autoDiscountLabel ? ` (${autoDiscountLabel})` : ''}
                    </span>
                    <span className="tabular-nums">
                      -{autoDiscountTotal.toLocaleString('fr-FR')} F
                    </span>
                  </div>
                )}

                <div className="flex justify-between">
                  <span className="text-ink-500">Livraison</span>
                  <span className="text-ink-900 tabular-nums">
                    {deliveryMode === 'click_and_collect'
                      ? 'Gratuit'
                      : noZoneMatch
                      ? '—'
                      : selectedZone
                      ? finalDeliveryFee > 0
                        ? `${finalDeliveryFee.toLocaleString('fr-FR')} F`
                        : 'Gratuit'
                      : 'À sélectionner'}
                  </span>
                </div>

                {promoResult?.valid && codeDiscountAmount > 0 && (
                  <div className="flex justify-between text-sm text-success-700">
                    <span>Réduction ({promoResult.code})</span>
                    <span className="tabular-nums">
                      -{codeDiscountAmount.toLocaleString('fr-FR')} F
                    </span>
                  </div>
                )}

                <div className="flex justify-between pt-2 border-t border-cream-300 font-semibold text-base">
                  <span>Total</span>
                  <span className="tabular-nums">
                    {deliveryMode === 'seller_delivery' &&
                    (noZoneMatch || !selectedZone)
                      ? '—'
                      : `${total.toLocaleString('fr-FR')} FCFA`}
                  </span>
                </div>
              </div>

              <Button
                type="submit"
                size="lg"
                className="w-full"
                disabled={!canSubmit}
              >
                {pending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Envoi...
                  </>
                ) : (
                  'Confirmer ma commande'
                )}
              </Button>

              {!deliveryModeValid && deliveryMode === 'seller_delivery' && (
                <p className="text-xs text-danger-600 flex items-center gap-1.5">
                  <AlertCircle className="h-3 w-3 shrink-0" />
                  {noZoneMatch
                    ? 'Zone non couverte par la boutique'
                    : !selectedZone
                    ? 'Sélectionnez votre zone de livraison'
                    : 'Adresse et zone requises pour la livraison'}
                </p>
              )}
            </CardContent>
          </Card>

          <Link
            href="/panier"
            className="block text-center text-sm text-berry-600 hover:underline"
          >
            ← Retour au panier
          </Link>
        </aside>
      </form>
    </div>
  )
}