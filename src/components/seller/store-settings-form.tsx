'use client'

import { useState, useTransition } from 'react'
import {
  Save,
  Loader2,
  Store,
  Clock,
  MapPin,
  Truck,
  Eye,
  EyeOff,
  Banknote,
  Smartphone,
  Pause,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Alert } from '@/components/ui/alert'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { StoreImageUploader } from './store-image-uploader'
import { StoreHoursEditor } from './store-hours-editor'
import { DeliveryZonesEditor } from './delivery-zones-editor'
import { AddressAutocomplete } from '@/components/geo/address-autocomplete'
import { GeolocationButton } from '@/components/geo/geolocation-button'
import type { GeoResult } from '@/actions/geocoding'
import {
  updateStoreSettingsAction,
  type StoreSettingsState,
} from '@/actions/store-settings'
import {
  DAY_ORDER,
  DEFAULT_DAY,
  type BusinessHours,
} from '@/lib/stores/hours'
import type { DeliveryZone } from '@/lib/payment/types'

function normalizeHours(raw: BusinessHours | null | undefined): BusinessHours {
  const out: BusinessHours = {}
  for (const d of DAY_ORDER) {
    const day = raw?.[d]
    out[d] = day
      ? {
          closed: !!day.closed,
          open: day.open || DEFAULT_DAY.open,
          close: day.close || DEFAULT_DAY.close,
        }
      : { ...DEFAULT_DAY }
  }
  return out
}

interface Props {
  store: {
    id: string
    name: string
    description: string | null
    phone: string | null
    whatsapp_phone: string | null
    email: string | null
    address_text: string | null
    city: string | null
    district: string | null
    landmark: string | null
    latitude: number | null
    longitude: number | null
    logo_url: string | null
    cover_url: string | null
    accepts_delivery: boolean
    accepts_pickup: boolean
    min_preparation_minutes: number
    max_concurrent_orders: number | null
    is_open: boolean
    is_active: boolean
    is_manually_closed: boolean
    status_note: string | null
    business_hours: BusinessHours | null
    accepts_cash_on_delivery: boolean
    accepts_online_payment: boolean
    mobile_money_number: string | null
    online_payment_instructions: string | null
  }
  zones: DeliveryZone[]
  bounds: { min: number; max: number }
}

export function StoreSettingsForm({ store, zones, bounds }: Props) {
  const [isPending, startTransition] = useTransition()
  const [state, setState] = useState<StoreSettingsState>(null)

  const isPaused = Boolean(store.is_manually_closed)

  const [form, setForm] = useState({
    name: store.name ?? '',
    description: store.description ?? '',
    phone: store.phone ?? '',
    whatsapp_phone: store.whatsapp_phone ?? '',
    email: store.email ?? '',
    address_text: store.address_text ?? '',
    city: store.city ?? '',
    district: store.district ?? '',
    landmark: store.landmark ?? '',
    latitude:
      typeof store.latitude === 'number' ? store.latitude : null,
    longitude:
      typeof store.longitude === 'number' ? store.longitude : null,
    logo_url: store.logo_url ?? '',
    cover_url: store.cover_url ?? '',
    accepts_delivery: store.accepts_delivery,
    accepts_pickup: store.accepts_pickup,
    min_preparation_minutes: store.min_preparation_minutes ?? 30,
    max_concurrent_orders:
      store.max_concurrent_orders === null
        ? ''
        : String(store.max_concurrent_orders),
    is_open: store.is_open,
    is_active: store.is_active,
    status_note: store.status_note ?? '',
    business_hours: normalizeHours(store.business_hours),
    accepts_cash_on_delivery: store.accepts_cash_on_delivery ?? true,
    accepts_online_payment: store.accepts_online_payment ?? false,
    mobile_money_number: store.mobile_money_number ?? '',
    online_payment_instructions:
      store.online_payment_instructions ?? '',
  })

  function update<K extends keyof typeof form>(
    key: K,
    value: (typeof form)[K]
  ) {
    setForm((f) => ({ ...f, [key]: value }))
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setState(null)

    startTransition(async () => {
      const res = await updateStoreSettingsAction(store.id, {
        ...form,
        max_concurrent_orders:
          form.max_concurrent_orders === ''
            ? null
            : Number(form.max_concurrent_orders),
        business_hours: normalizeHours(form.business_hours),
      })
      setState(res)
    })
  }

  function applyGeo(res: GeoResult | null) {
    if (res) {
      setForm((f) => ({
        ...f,
        address_text: res.label,
        latitude: res.latitude,
        longitude: res.longitude,
      }))
    } else {
      setForm((f) => ({ ...f, latitude: null, longitude: null }))
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {state && 'error' in state && (
        <Alert variant="danger">{state.error}</Alert>
      )}
      {state && 'success' in state && (
        <Alert variant="success">✅ Boutique mise à jour avec succès.</Alert>
      )}

      {/* ===== Visibilité & ouverture ===== */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Store className="h-4 w-4 text-berry-600" />
            Disponibilité de la boutique
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {isPaused && (
            <Alert variant="warning">
              <span className="inline-flex items-start gap-2">
                <Pause className="h-4 w-4 shrink-0 mt-0.5" />
                <span>
                  Votre boutique est actuellement <strong>en pause</strong> via la
                  « Zone dangereuse ». Le statut « Accepter les commandes »
                  ci-dessous n’a pas d’effet tant que la pause est active.
                  Désactivez la pause pour reprendre le contrôle de ce réglage.
                </span>
              </span>
            </Alert>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex items-start gap-3 rounded-lg border border-cream-300 bg-white p-3 cursor-pointer">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(e) => update('is_active', e.target.checked)}
                className="mt-1 h-4 w-4 rounded border-ink-300 text-berry-600"
              />
              <div>
                <p className="text-sm font-medium text-ink-900 flex items-center gap-1.5">
                  {form.is_active ? (
                    <Eye className="h-3.5 w-3.5 text-success-600" />
                  ) : (
                    <EyeOff className="h-3.5 w-3.5 text-ink-400" />
                  )}
                  Boutique visible sur la plateforme
                </p>
                <p className="text-xs text-ink-500 mt-0.5">
                  Décochez pour masquer complètement votre boutique et vos
                  produits aux clients.
                </p>
              </div>
            </label>

            <label
              className={
                isPaused
                  ? 'flex items-start gap-3 rounded-lg border border-cream-300 bg-cream-50 p-3 opacity-60 cursor-not-allowed'
                  : 'flex items-start gap-3 rounded-lg border border-cream-300 bg-white p-3 cursor-pointer'
              }
            >
              <input
                type="checkbox"
                checked={form.is_open}
                onChange={(e) => update('is_open', e.target.checked)}
                disabled={isPaused}
                className="mt-1 h-4 w-4 rounded border-ink-300 text-berry-600"
              />
              <div>
                <p className="text-sm font-medium text-ink-900">
                  Accepter les commandes (ouvert)
                </p>
                <p className="text-xs text-ink-500 mt-0.5">
                  {isPaused
                    ? 'Désactivez la pause dans la « Zone dangereuse » pour reprendre le contrôle de ce réglage.'
                    : 'Décochez pour fermer temporairement la boutique. Elle reste visible mais marquée « Fermée ».'}
                </p>
              </div>
            </label>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="status_note">
              Message affiché si la boutique est fermée (optionnel)
            </Label>
            <Input
              id="status_note"
              value={form.status_note}
              onChange={(e) => update('status_note', e.target.value)}
              placeholder="Ex : De retour lundi prochain, merci de votre patience"
              maxLength={300}
            />
          </div>
        </CardContent>
      </Card>

      {/* ===== Identité visuelle ===== */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Identité visuelle</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label>Logo de la boutique</Label>
            <p className="text-xs text-ink-400 mb-2">
              Carré de préférence (ex. 256×256). Affiché dans les cartes
              boutique et le header.
            </p>
            <StoreImageUploader
              storeId={store.id}
              kind="logo"
              aspect="square"
              value={form.logo_url || null}
              onChange={(url) => update('logo_url', url ?? '')}
            />
          </div>

          <div>
            <Label>Bannière / image de couverture</Label>
            <p className="text-xs text-ink-400 mb-2">
              Format large recommandé (ex. 1600×500). Affichée en haut de votre
              page boutique.
            </p>
            <StoreImageUploader
              storeId={store.id}
              kind="cover"
              aspect="wide"
              value={form.cover_url || null}
              onChange={(url) => update('cover_url', url ?? '')}
            />
          </div>
        </CardContent>
      </Card>

      {/* ===== Informations générales ===== */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Informations générales</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="name">Nom de la boutique *</Label>
            <Input
              id="name"
              value={form.name}
              onChange={(e) => update('name', e.target.value)}
              required
              maxLength={80}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={form.description}
              onChange={(e) => update('description', e.target.value)}
              rows={4}
              maxLength={1000}
              placeholder="Présentez votre univers, vos spécialités, votre histoire..."
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="phone">Téléphone</Label>
              <Input
                id="phone"
                value={form.phone}
                onChange={(e) => update('phone', e.target.value)}
                placeholder="+223 94 61 41 47"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="whatsapp_phone">WhatsApp</Label>
              <Input
                id="whatsapp_phone"
                value={form.whatsapp_phone}
                onChange={(e) => update('whatsapp_phone', e.target.value)}
                placeholder="+223 94 61 41 47"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="email">Email professionnel (optionnel)</Label>
            <Input
              id="email"
              type="email"
              value={form.email}
              onChange={(e) => update('email', e.target.value)}
              placeholder="contact@maboutique.com"
            />
          </div>
        </CardContent>
      </Card>

      {/* ===== Localisation ===== */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <MapPin className="h-4 w-4 text-berry-600" />
            Localisation
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-3">
            <AddressAutocomplete
              label="Adresse complète *"
              placeholder="Ex : Hamdallaye, Rue 405, Bamako…"
              value={form.address_text}
              onChange={(v) => update('address_text', v)}
              defaultLatitude={form.latitude}
              defaultLongitude={form.longitude}
              onSelect={applyGeo}
              required
            />
            <GeolocationButton
              onResolved={(res) => {
                setForm((f) => ({
                  ...f,
                  address_text: res.label,
                  latitude: res.latitude,
                  longitude: res.longitude,
                }))
              }}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="city">Ville</Label>
              <Input
                id="city"
                value={form.city}
                onChange={(e) => update('city', e.target.value)}
                placeholder="Bamako"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="district">Quartier</Label>
              <Input
                id="district"
                value={form.district}
                onChange={(e) => update('district', e.target.value)}
                placeholder="Hamdallaye"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="landmark">Point de repère</Label>
            <Input
              id="landmark"
              value={form.landmark}
              onChange={(e) => update('landmark', e.target.value)}
              placeholder="En face de la pharmacie..."
            />
          </div>
        </CardContent>
      </Card>

      {/* ===== Réception & préparation ===== */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Truck className="h-4 w-4 text-berry-600" />
            Modes de réception & préparation
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex items-center gap-2 rounded-lg border border-cream-300 bg-white p-3 cursor-pointer">
              <input
                type="checkbox"
                checked={form.accepts_pickup}
                onChange={(e) => update('accepts_pickup', e.target.checked)}
                className="h-4 w-4 rounded border-ink-300 text-berry-600"
              />
              <span className="text-sm text-ink-900">Retrait en boutique</span>
            </label>

            <label className="flex items-center gap-2 rounded-lg border border-cream-300 bg-white p-3 cursor-pointer">
              <input
                type="checkbox"
                checked={form.accepts_delivery}
                onChange={(e) => update('accepts_delivery', e.target.checked)}
                className="h-4 w-4 rounded border-ink-300 text-berry-600"
              />
              <span className="text-sm text-ink-900">Livraison</span>
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="min_preparation_minutes">
                Délai de préparation (minutes)
              </Label>
              <Input
                id="min_preparation_minutes"
                type="number"
                min={0}
                max={1440}
                value={form.min_preparation_minutes}
                onChange={(e) =>
                  update('min_preparation_minutes', Number(e.target.value))
                }
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="max_concurrent_orders">
                Commandes simultanées max (optionnel)
              </Label>
              <Input
                id="max_concurrent_orders"
                type="number"
                min={1}
                max={500}
                value={form.max_concurrent_orders}
                onChange={(e) =>
                  update('max_concurrent_orders', e.target.value)
                }
                placeholder="Illimité"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ===== Zones de livraison ===== */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Truck className="h-4 w-4 text-berry-600" />
            Zones de livraison
          </CardTitle>
          {!form.accepts_delivery && (
            <p className="text-xs text-ink-500 mt-1">
              Activez « Livraison » ci-dessus pour proposer ces zones à vos
              clients.
            </p>
          )}
        </CardHeader>
        <CardContent>
          <DeliveryZonesEditor
            storeId={store.id}
            zones={zones}
            bounds={bounds}
          />
        </CardContent>
      </Card>

      {/* ===== Paiement ===== */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Banknote className="h-4 w-4 text-berry-600" />
            Modes de paiement acceptés
          </CardTitle>
          <p className="text-xs text-ink-500 mt-1">
            Le client choisira parmi les modes que vous activez.
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex items-start gap-3 rounded-lg border border-cream-300 bg-white p-3 cursor-pointer">
              <input
                type="checkbox"
                checked={form.accepts_cash_on_delivery}
                onChange={(e) =>
                  update('accepts_cash_on_delivery', e.target.checked)
                }
                className="mt-1 h-4 w-4 rounded border-ink-300 text-berry-600"
              />
              <div>
                <p className="text-sm font-medium text-ink-900">
                  Paiement à la livraison
                </p>
                <p className="text-xs text-ink-500 mt-0.5">
                  Le client paie en main propre (livraison ou retrait).
                </p>
              </div>
            </label>

            <label className="flex items-start gap-3 rounded-lg border border-cream-300 bg-white p-3 cursor-pointer">
              <input
                type="checkbox"
                checked={form.accepts_online_payment}
                onChange={(e) =>
                  update('accepts_online_payment', e.target.checked)
                }
                className="mt-1 h-4 w-4 rounded border-ink-300 text-berry-600"
              />
              <div>
                <p className="text-sm font-medium text-ink-900 flex items-center gap-1.5">
                  <Smartphone className="h-3.5 w-3.5 text-berry-600" />
                  Paiement mobile (transfert)
                </p>
                <p className="text-xs text-ink-500 mt-0.5">
                  Le client transfère après acceptation, vous validez.
                </p>
              </div>
            </label>
          </div>

          {form.accepts_online_payment && (
            <div className="space-y-3 pt-2 border-t border-cream-200">
              <div className="space-y-1.5">
                <Label htmlFor="mobile_money_number">
                  Numéro mobile money marchand *
                </Label>
                <Input
                  id="mobile_money_number"
                  value={form.mobile_money_number}
                  onChange={(e) =>
                    update('mobile_money_number', e.target.value)
                  }
                  placeholder="+223 94 61 41 47"
                  required
                />
                <p className="text-xs text-ink-400">
                  Ce numéro sera affiché au client après acceptation de sa
                  commande.
                </p>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="online_payment_instructions">
                  Instructions complémentaires (optionnel)
                </Label>
                <Textarea
                  id="online_payment_instructions"
                  value={form.online_payment_instructions}
                  onChange={(e) =>
                    update('online_payment_instructions', e.target.value)
                  }
                  rows={3}
                  maxLength={1000}
                  placeholder="Ex : Envoyez le montant par Orange Money, puis collez la référence."
                />
              </div>
            </div>
          )}

          {!form.accepts_cash_on_delivery && !form.accepts_online_payment && (
            <Alert variant="warning">
              Au moins un mode de paiement doit être activé pour recevoir des
              commandes.
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* ===== Horaires ===== */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Clock className="h-4 w-4 text-berry-600" />
            Horaires d&apos;ouverture
          </CardTitle>
        </CardHeader>
        <CardContent>
          <StoreHoursEditor
            value={form.business_hours}
            onChange={(hours) => update('business_hours', hours)}
          />
        </CardContent>
      </Card>

      {/* Submit */}
      <div className="flex items-center justify-end gap-3 pt-2">
        <Button type="submit" disabled={isPending}>
          {isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          Enregistrer les modifications
        </Button>
      </div>
    </form>
  )
}