'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2, MapPin, Store, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Alert } from '@/components/ui/alert'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { createOrderAction } from '@/actions/orders'
import { createAddressAction } from '@/actions/addresses'

interface Props {
  store: { name: string; acceptsPickup: boolean; acceptsDelivery: boolean }
  items: { name: string; quantity: number; unit_price: number; line_total: number }[]
  subtotal: number
  addresses: any[]
  zones: any[]
}

export function CheckoutForm({ store, items, subtotal, addresses, zones }: Props) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  const canPickup = store.acceptsPickup
  const canDeliver = store.acceptsDelivery && zones.length > 0

  const [deliveryMode, setDeliveryMode] = useState<'click_and_collect' | 'seller_delivery'>(
    canPickup ? 'click_and_collect' : 'seller_delivery'
  )
  const [addressId, setAddressId] = useState<string>(addresses[0]?.id ?? '')
  const [zoneId, setZoneId] = useState<string>('')
  const [newAddressMode, setNewAddressMode] = useState(addresses.length === 0)
  const [paymentMethod, setPaymentMethod] = useState<'cash_on_delivery'>('cash_on_delivery')
  const [notes, setNotes] = useState('')

  const selectedZone = zones.find((z) => z.id === zoneId)
  const deliveryFee = deliveryMode === 'seller_delivery' ? (selectedZone?.fee ?? 0) : 0
  const total = subtotal + deliveryFee

  async function handleCreateAddress(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    const fd = new FormData(e.currentTarget)
    const res = await createAddressAction({
      label: fd.get('label'),
      city: fd.get('city'),
      district: fd.get('district'),
      street: fd.get('street') || undefined,
      landmark: fd.get('landmark') || undefined,
      phone: fd.get('phone'),
    })
    if (res && 'error' in res) {
      setError(res.error)
    } else if (res && 'success' in res) {
      setAddressId(res.addressId)
      setNewAddressMode(false)
      router.refresh()
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    if (deliveryMode === 'seller_delivery') {
      if (!addressId) return setError('Sélectionnez une adresse')
      if (!zoneId) return setError('Sélectionnez une zone de livraison')
    }

    startTransition(async () => {
      const res = await createOrderAction({
        deliveryMode,
        addressId: deliveryMode === 'seller_delivery' ? addressId : undefined,
        deliveryZoneId: deliveryMode === 'seller_delivery' ? zoneId : undefined,
        paymentMethod,
        clientNotes: notes || undefined,
      })
      if (res && 'error' in res) setError(res.error)
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && <Alert variant="danger">{error}</Alert>}

      {/* Mode de récupération */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Mode de récupération</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {canPickup && (
            <label className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${deliveryMode === 'click_and_collect' ? 'border-chocolate-500 bg-chocolate-50' : 'border-chocolate-200'}`}>
              <input
                type="radio"
                name="deliveryMode"
                value="click_and_collect"
                checked={deliveryMode === 'click_and_collect'}
                onChange={() => setDeliveryMode('click_and_collect')}
                className="mt-1 accent-chocolate-600"
              />
              <div>
                <p className="font-medium text-chocolate-900 flex items-center gap-2">
                  <Store className="h-4 w-4" /> Retrait à la boutique
                </p>
                <p className="text-sm text-gray-600">Gratuit — Vous récupérez votre commande chez le vendeur</p>
              </div>
            </label>
          )}

          {canDeliver && (
            <label className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${deliveryMode === 'seller_delivery' ? 'border-chocolate-500 bg-chocolate-50' : 'border-chocolate-200'}`}>
              <input
                type="radio"
                name="deliveryMode"
                value="seller_delivery"
                checked={deliveryMode === 'seller_delivery'}
                onChange={() => setDeliveryMode('seller_delivery')}
                className="mt-1 accent-chocolate-600"
              />
              <div>
                <p className="font-medium text-chocolate-900 flex items-center gap-2">
                  <MapPin className="h-4 w-4" /> Livraison
                </p>
                <p className="text-sm text-gray-600">Frais selon la zone</p>
              </div>
            </label>
          )}

          {!canPickup && !canDeliver && (
            <Alert variant="warning">
              Cette boutique n&apos;accepte ni le retrait ni la livraison pour le moment.
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* Adresse + zone si livraison */}
      {deliveryMode === 'seller_delivery' && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Adresse de livraison</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {addresses.length > 0 && !newAddressMode && (
              <div className="space-y-2">
                {addresses.map((a) => (
                  <label
                    key={a.id}
                    className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer ${addressId === a.id ? 'border-chocolate-500 bg-chocolate-50' : 'border-chocolate-200'}`}
                  >
                    <input
                      type="radio"
                      name="addressId"
                      checked={addressId === a.id}
                      onChange={() => setAddressId(a.id)}
                      className="mt-1 accent-chocolate-600"
                    />
                    <div className="text-sm">
                      <p className="font-medium text-chocolate-900">{a.label}</p>
                      <p className="text-gray-600">
                        {[a.district, a.city].filter(Boolean).join(', ')}
                        {a.landmark && ` — ${a.landmark}`}
                      </p>
                      <p className="text-gray-500 text-xs">{a.phone}</p>
                    </div>
                  </label>
                ))}
                <Button type="button" variant="outline" size="sm" onClick={() => setNewAddressMode(true)}>
                  <Plus className="h-4 w-4" /> Nouvelle adresse
                </Button>
              </div>
            )}

            {newAddressMode && (
              <div className="space-y-3 p-4 bg-cream-50 rounded-lg">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label htmlFor="label">Libellé *</Label>
                    <Input id="label" name="label" placeholder="Domicile" required />
                  </div>
                  <div>
                    <Label htmlFor="phone">Téléphone *</Label>
                    <Input id="phone" name="phone" type="tel" placeholder="+223..." required />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label htmlFor="city">Ville *</Label>
                    <Input id="city" name="city" placeholder="Bamako" required />
                  </div>
                  <div>
                    <Label htmlFor="district">Quartier *</Label>
                    <Input id="district" name="district" placeholder="Hamdallaye" required />
                  </div>
                </div>
                <div>
                  <Label htmlFor="street">Rue (facultatif)</Label>
                  <Input id="street" name="street" placeholder="Rue 123" />
                </div>
                <div>
                  <Label htmlFor="landmark">Point de repère (facultatif)</Label>
                  <Input id="landmark" name="landmark" placeholder="Près de..." />
                </div>
                <div className="flex gap-2">
                  <Button type="button" size="sm" onClick={(e) => handleCreateAddress(e as any)}>
                    Enregistrer l&apos;adresse
                  </Button>
                  {addresses.length > 0 && (
                    <Button type="button" size="sm" variant="ghost" onClick={() => setNewAddressMode(false)}>
                      Annuler
                    </Button>
                  )}
                </div>
              </div>
            )}

            <div className="pt-2 border-t border-chocolate-100">
              <Label htmlFor="zoneId">Zone de livraison *</Label>
              <select
                id="zoneId"
                value={zoneId}
                onChange={(e) => setZoneId(e.target.value)}
                required
                className="mt-1.5 flex h-10 w-full rounded-lg border border-chocolate-200 bg-white px-3 py-2 text-sm"
              >
                <option value="">-- Choisir --</option>
                {zones.map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.name} — {z.fee} FCFA
                    {z.min_order_amount ? ` (min ${z.min_order_amount} FCFA)` : ''}
                  </option>
                ))}
              </select>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Paiement */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Mode de paiement</CardTitle>
        </CardHeader>
        <CardContent>
          <label className="flex items-start gap-3 p-3 rounded-lg border border-chocolate-500 bg-chocolate-50">
            <input
              type="radio"
              checked={paymentMethod === 'cash_on_delivery'}
              onChange={() => setPaymentMethod('cash_on_delivery')}
              className="mt-1 accent-chocolate-600"
            />
            <div>
              <p className="font-medium text-chocolate-900">Paiement à la livraison / retrait</p>
              <p className="text-sm text-gray-600">Payez en espèces à la réception</p>
            </div>
          </label>
        </CardContent>
      </Card>

      {/* Notes */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Notes pour le vendeur (facultatif)</CardTitle>
        </CardHeader>
        <CardContent>
          <Textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Ex: sans noix, décoration particulière..."
            rows={3}
            maxLength={500}
          />
        </CardContent>
      </Card>

      {/* Récap */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Récapitulatif</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          {items.map((it, i) => (
            <div key={i} className="flex justify-between">
              <span className="text-gray-700">
                {it.name} × {it.quantity}
              </span>
              <span className="text-chocolate-900">
                {it.line_total.toLocaleString('fr-FR')} FCFA
              </span>
            </div>
          ))}
          <div className="flex justify-between pt-2 border-t border-chocolate-100">
            <span className="text-gray-600">Sous-total</span>
            <span>{subtotal.toLocaleString('fr-FR')} FCFA</span>
          </div>
          {deliveryMode === 'seller_delivery' && (
            <div className="flex justify-between">
              <span className="text-gray-600">Livraison</span>
              <span>{deliveryFee.toLocaleString('fr-FR')} FCFA</span>
            </div>
          )}
          <div className="flex justify-between pt-2 border-t border-chocolate-100 text-base font-bold">
            <span className="text-chocolate-900">Total</span>
            <span className="text-chocolate-900">{total.toLocaleString('fr-FR')} FCFA</span>
          </div>
        </CardContent>
      </Card>

      <Button type="submit" size="lg" className="w-full" disabled={isPending}>
        {isPending ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" /> Traitement...
          </>
        ) : (
          `Confirmer la commande — ${total.toLocaleString('fr-FR')} FCFA`
        )}
      </Button>
    </form>
  )
}