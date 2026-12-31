// src/components/account/addresses-list.tsx

'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import {
  Plus,
  Edit3,
  Trash2,
  Star,
  Loader2,
  MapPin,
  Phone,
  X,
  Crosshair,
  Eye,
  EyeOff,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Alert } from '@/components/ui/alert'
import { cn } from '@/lib/utils'
import {
  createAddressAction,
  updateAddressAction,
  deleteAddressAction,
  setDefaultAddressAction,
  toggleLocationEnabledAction,
} from '@/actions/addresses'
import { AddressAutocomplete } from '@/components/geo/address-autocomplete'
import { GeolocationButton } from '@/components/geo/geolocation-button'
import type { GeoResult } from '@/actions/geocoding'

export interface AddressItem {
  id: string
  label: string
  city: string | null
  district: string | null
  street: string | null
  landmark: string | null
  phone: string | null
  is_default: boolean
  latitude: number | null
  longitude: number | null
  location_enabled: boolean
}

interface AddressesListProps {
  addresses: AddressItem[]
}

interface AddressInput {
  label: string
  city: string
  district: string
  street: string
  landmark: string
  phone: string
  latitude: number | null
  longitude: number | null
  location_enabled: boolean
}

// ============================================================
// Formulaire d'adresse
// ============================================================

function AddressForm({
  address,
  isPending,
  onSubmit,
  onCancel,
}: {
  address?: AddressItem
  isPending: boolean
  onSubmit: (input: AddressInput) => void
  onCancel: () => void
}) {
  const [form, setForm] = useState({
    label: address?.label ?? '',
    phone: address?.phone ?? '',
    city: address?.city ?? '',
    district: address?.district ?? '',
    street: address?.street ?? '',
    landmark: address?.landmark ?? '',
    latitude: address?.latitude ?? null,
    longitude: address?.longitude ?? null,
    location_enabled: address?.location_enabled ?? false,
  })

  function update<K extends keyof typeof form>(
    key: K,
    value: (typeof form)[K]
  ) {
    setForm((f) => ({ ...f, [key]: value }))
  }

  // Applique un GeoResult (issu de l'autocomplete OU du bouton GPS)
  // ✅ Préserve les champs déjà saisis manuellement si non vides
  function applyGeoResult(res: GeoResult | null) {
    if (res) {
      setForm((f) => ({
        ...f,
        street: f.street || res.street || '',
        district: f.district || res.district || '',
        city: f.city || res.city || '',
        latitude: res.latitude,
        longitude: res.longitude,
        location_enabled: true,
      }))
    } else {
      setForm((f) => ({ ...f, latitude: null, longitude: null }))
    }
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    onSubmit({
      label: form.label,
      city: form.city,
      district: form.district,
      street: form.street,
      landmark: form.landmark,
      phone: form.phone,
      latitude: form.latitude,
      longitude: form.longitude,
      location_enabled: form.location_enabled,
    })
  }

  const hasCoords = form.latitude !== null && form.longitude !== null

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 p-4 rounded-lg border border-berry-200 bg-berry-50"
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="label">Libellé *</Label>
          <Input
            id="label"
            value={form.label}
            onChange={(e) => update('label', e.target.value)}
            placeholder="Domicile, Travail..."
            required
            maxLength={50}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="phone">Téléphone *</Label>
          <Input
            id="phone"
            type="tel"
            value={form.phone}
            onChange={(e) => update('phone', e.target.value)}
            placeholder="+223 70 00 00 00"
            required
          />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="city">Ville *</Label>
          <Input
            id="city"
            value={form.city}
            onChange={(e) => update('city', e.target.value)}
            placeholder="Bamako"
            required
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="district">Quartier *</Label>
          <Input
            id="district"
            value={form.district}
            onChange={(e) => update('district', e.target.value)}
            placeholder="Hamdallaye"
            required
          />
        </div>
      </div>

      {/* ✅ Adresse avec autocomplete */}
      <AddressAutocomplete
        label="Rue / adresse (recommandé)"
        placeholder="Ex : Hamdallaye, Rue 405…"
        value={form.street}
        onChange={(v) => update('street', v)}
        defaultLatitude={form.latitude}
        defaultLongitude={form.longitude}
        onSelect={applyGeoResult}
        showCoordinates={false}
      />

      <div className="space-y-1.5">
        <Label htmlFor="landmark">Point de repère (facultatif)</Label>
        <Input
          id="landmark"
          value={form.landmark}
          onChange={(e) => update('landmark', e.target.value)}
          placeholder="À côté de la pharmacie centrale"
        />
      </div>

      {/* ===== Localisation GPS ===== */}
      <div className="rounded-lg border border-cream-300 bg-white p-3 space-y-3">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="text-sm">
            <p className="font-medium text-ink-900 flex items-center gap-1.5">
              <Crosshair className="h-4 w-4 text-berry-600" />
              Localisation exacte (optionnel)
            </p>
            <p className="text-xs text-ink-500 mt-0.5">
              Partagez votre position GPS pour aider le livreur à vous trouver
              plus facilement.
            </p>
          </div>

          {!hasCoords ? (
            <GeolocationButton
              onResolved={(res) => {
                setForm((f) => ({
                  ...f,
                  // ✅ Ne remplit que si vide — respecte la saisie manuelle
                  street: f.street || res.street || '',
                  district: f.district || res.district || '',
                  city: f.city || res.city || '',
                  latitude: res.latitude,
                  longitude: res.longitude,
                  location_enabled: true,
                }))
              }}
            />
          ) : (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                update('latitude', null)
                update('longitude', null)
                update('location_enabled', false)
              }}
            >
              <X className="h-3.5 w-3.5" />
              Retirer
            </Button>
          )}
        </div>

        {hasCoords && (
          <div className="space-y-2">
            <div className="rounded-md bg-cream-100 px-3 py-2 text-xs font-mono text-ink-600 flex items-center gap-2">
              <MapPin className="h-3.5 w-3.5 text-berry-600 shrink-0" />
              {form.latitude!.toFixed(6)}, {form.longitude!.toFixed(6)}
            </div>

            <label className="flex items-center gap-2 text-sm text-ink-700 cursor-pointer">
              <input
                type="checkbox"
                checked={form.location_enabled}
                onChange={(e) =>
                  update('location_enabled', e.target.checked)
                }
                className="h-4 w-4 rounded border-ink-300 text-berry-600"
              />
              Partager ma position exacte avec le livreur
            </label>

            <p className="text-xs text-ink-400">
              Vous pouvez désactiver ce partage à tout moment. La position
              reste enregistrée pour la réactiver facilement.
            </p>
          </div>
        )}
      </div>

      <div className="flex gap-2 flex-wrap">
        <Button type="submit" size="sm" disabled={isPending}>
          {isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            'Enregistrer'
          )}
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onCancel}
          disabled={isPending}
        >
          <X className="h-4 w-4" /> Annuler
        </Button>
      </div>
    </form>
  )
}

// ============================================================
// Liste + orchestration
// ============================================================

export function AddressesList({ addresses }: AddressesListProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [mode, setMode] = useState<'list' | 'add' | string>('list')
  const [error, setError] = useState<string | null>(null)

  function handleSubmit(input: AddressInput, addressId?: string) {
    setError(null)
    startTransition(async () => {
      const res = addressId
        ? await updateAddressAction(addressId, input)
        : await createAddressAction(input)

      if (res && 'error' in res) setError(res.error)
      else {
        setMode('list')
        router.refresh()
      }
    })
  }

  function handleDelete(id: string) {
    setError(null)
    startTransition(async () => {
      const res = await deleteAddressAction(id)
      if (res && 'error' in res) setError(res.error)
      else router.refresh()
    })
  }

  function handleSetDefault(id: string) {
    setError(null)
    startTransition(async () => {
      const res = await setDefaultAddressAction(id)
      if (res && 'error' in res) setError(res.error)
      else router.refresh()
    })
  }

  function handleToggleLocation(id: string, enabled: boolean) {
    setError(null)
    startTransition(async () => {
      const res = await toggleLocationEnabledAction(id, enabled)
      if (res && 'error' in res) setError(res.error)
      else router.refresh()
    })
  }

  return (
    <div className="space-y-4">
      {error && <Alert variant="danger">{error}</Alert>}

      {mode === 'list' && (
        <>
          {addresses.length === 0 ? (
            <div className="rounded-xl border border-dashed border-cream-300 bg-white p-8 text-center">
              <MapPin className="h-8 w-8 text-ink-300 mx-auto mb-2" />
              <p className="text-sm text-ink-500">
                Aucune adresse enregistrée pour le moment.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {addresses.map((a) => {
                const hasCoords =
                  a.latitude !== null && a.longitude !== null
                return (
                  <div
                    key={a.id}
                    className={cn(
                      'flex items-start gap-3 p-4 rounded-lg border bg-white',
                      a.is_default
                        ? 'border-berry-300'
                        : 'border-cream-300'
                    )}
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <span className="font-medium text-ink-900">
                          {a.label}
                        </span>
                        {a.is_default && (
                          <Badge variant="honey" className="text-[10px]">
                            Par défaut
                          </Badge>
                        )}
                        {hasCoords && a.location_enabled && (
                          <Badge
                            variant="success"
                            className="text-[10px] gap-1"
                          >
                            <MapPin className="h-2.5 w-2.5" />
                            Position partagée
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm text-ink-600">
                        {[a.district, a.city].filter(Boolean).join(', ')}
                      </p>
                      {a.street && (
                        <p className="text-sm text-ink-500">{a.street}</p>
                      )}
                      {a.landmark && (
                        <p className="text-xs text-ink-500">
                          Point de repère : {a.landmark}
                        </p>
                      )}
                      {a.phone && (
                        <p className="text-xs text-ink-500 flex items-center gap-1 mt-1">
                          <Phone className="h-3 w-3" />
                          {a.phone}
                        </p>
                      )}

                      {hasCoords && (
                        <div className="mt-2 flex items-center gap-2 flex-wrap">
                          <span className="text-[11px] font-mono text-ink-400">
                            📍 {a.latitude!.toFixed(4)},{' '}
                            {a.longitude!.toFixed(4)}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              handleToggleLocation(a.id, !a.location_enabled)
                            }
                            disabled={isPending}
                            className="inline-flex items-center gap-1 text-xs text-berry-600 hover:underline"
                          >
                            {a.location_enabled ? (
                              <>
                                <EyeOff className="h-3 w-3" />
                                Désactiver
                              </>
                            ) : (
                              <>
                                <Eye className="h-3 w-3" />
                                Activer le partage
                              </>
                            )}
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-col gap-1 shrink-0">
                      {!a.is_default && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleSetDefault(a.id)}
                          disabled={isPending}
                          className="text-xs"
                        >
                          <Star className="h-3 w-3" />
                          Définir par défaut
                        </Button>
                      )}
                      <div className="flex gap-1 justify-end">
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => setMode(a.id)}
                          disabled={isPending}
                          aria-label="Modifier"
                        >
                          <Edit3 className="h-4 w-4" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => handleDelete(a.id)}
                          disabled={isPending}
                          className="text-danger-600 hover:bg-danger-50"
                          aria-label="Supprimer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          <Button
            onClick={() => setMode('add')}
            variant="outline"
            size="sm"
            disabled={isPending}
          >
            <Plus className="h-4 w-4" /> Ajouter une adresse
          </Button>
        </>
      )}

      {mode === 'add' && (
        <AddressForm
          isPending={isPending}
          onSubmit={(input) => handleSubmit(input)}
          onCancel={() => setMode('list')}
        />
      )}

      {mode !== 'list' &&
        mode !== 'add' &&
        (() => {
          const a = addresses.find((x) => x.id === mode)
          return a ? (
            <AddressForm
              address={a}
              isPending={isPending}
              onSubmit={(input) => handleSubmit(input, a.id)}
              onCancel={() => setMode('list')}
            />
          ) : null
        })()}
    </div>
  )
}