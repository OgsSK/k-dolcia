// src/components/seller/delivery-zones-editor.tsx

'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Plus, Trash2, MapPin, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Alert } from '@/components/ui/alert'
import {
  createDeliveryZoneAction,
  deleteDeliveryZoneAction,
  updateDeliveryZoneAction,
} from '@/actions/delivery-zones'
import type { DeliveryZone } from '@/lib/payment/types'

interface Props {
  storeId: string
  zones: DeliveryZone[]
  bounds: { min: number; max: number }
}

interface DraftZone {
  name: string
  city: string
  fee: string
  min_order_amount: string
  estimated_minutes: string
  is_active: boolean
}

const EMPTY: DraftZone = {
  name: '',
  city: '',
  fee: '',
  min_order_amount: '',
  estimated_minutes: '',
  is_active: true,
}

export function DeliveryZonesEditor({ storeId, zones, bounds }: Props) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [adding, setAdding] = useState(false)
  const [draft, setDraft] = useState<DraftZone>(EMPTY)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editDraft, setEditDraft] = useState<DraftZone>(EMPTY)

  function handleCreate() {
    setError(null)
    if (!draft.name.trim() || !draft.fee) {
      setError('Nom et frais requis')
      return
    }
    startTransition(async () => {
      const res = await createDeliveryZoneAction(storeId, {
        name: draft.name,
        city: draft.city || null,
        fee: Number(draft.fee),
        min_order_amount: draft.min_order_amount
          ? Number(draft.min_order_amount)
          : null,
        estimated_minutes: draft.estimated_minutes
          ? Number(draft.estimated_minutes)
          : null,
        is_active: draft.is_active,
      })
      if (res && 'error' in res) {
        setError(res.error)
      } else {
        setDraft(EMPTY)
        setAdding(false)
        router.refresh()
      }
    })
  }

  function handleUpdate(zoneId: string) {
    setError(null)
    startTransition(async () => {
      const res = await updateDeliveryZoneAction(storeId, zoneId, {
        name: editDraft.name,
        city: editDraft.city || null,
        fee: Number(editDraft.fee),
        min_order_amount: editDraft.min_order_amount
          ? Number(editDraft.min_order_amount)
          : null,
        estimated_minutes: editDraft.estimated_minutes
          ? Number(editDraft.estimated_minutes)
          : null,
        is_active: editDraft.is_active,
      })
      if (res && 'error' in res) {
        setError(res.error)
      } else {
        setEditingId(null)
        router.refresh()
      }
    })
  }

  function handleDelete(zoneId: string) {
    setError(null)
    startTransition(async () => {
      const res = await deleteDeliveryZoneAction(storeId, zoneId)
      if (res && 'error' in res) setError(res.error)
      else router.refresh()
    })
  }

  function startEdit(z: DeliveryZone) {
    const city = (z as any).city ?? ''
    setEditingId(z.id)
    setEditDraft({
      name: z.name,
      city,
      fee: String(z.fee),
      min_order_amount: z.min_order_amount
        ? String(z.min_order_amount)
        : '',
      estimated_minutes: z.estimated_minutes
        ? String(z.estimated_minutes)
        : '',
      is_active: z.is_active,
    })
  }

  function handleCreateKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter') {
      e.preventDefault()
      handleCreate()
    }
  }

  function handleUpdateKeyDown(e: React.KeyboardEvent, zoneId: string) {
    if (e.key === 'Enter') {
      e.preventDefault()
      handleUpdate(zoneId)
    }
  }

  return (
    <div className="space-y-4">
      {/* En-tête + guide vendeur */}
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="space-y-2 flex-1 min-w-0">
          <p className="text-sm text-ink-500">
            Définissez vos zones de livraison et les frais applicables.
            Bornes globales :{' '}
            <strong className="text-ink-900">
              {bounds.min} – {bounds.max} FCFA
            </strong>
            .
          </p>
          <p className="text-xs text-ink-700 bg-berry-50 border border-berry-200 rounded-lg p-2.5">
            💡 <strong>Nommez vos zones par quartier</strong> (ex :
            Hamdallaye, Badalabougou, Bamako Centre). Le client cliquera sur
            la zone qui correspond à son quartier — évitez les noms
            génériques comme « zone A ».
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setAdding((v) => !v)}
          className="shrink-0"
        >
          <Plus className="h-4 w-4" />
          Ajouter une zone
        </Button>
      </div>

      {error && <Alert variant="danger">{error}</Alert>}

      {zones.length > 0 && (
        <div className="space-y-2">
          {zones.map((z) => {
            const city = (z as any).city as string | null | undefined
            return (
              <div
                key={z.id}
                className="rounded-lg border border-cream-300 bg-white p-3"
              >
                {editingId === z.id ? (
                  <div className="space-y-3">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="space-y-1">
                        <Label className="text-xs">
                          Nom du quartier / de la zone *
                        </Label>
                        <Input
                          value={editDraft.name}
                          onChange={(e) =>
                            setEditDraft({
                              ...editDraft,
                              name: e.target.value,
                            })
                          }
                          onKeyDown={(e) => handleUpdateKeyDown(e, z.id)}
                          placeholder="Ex : Hamdallaye"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Ville / Commune</Label>
                        <Input
                          value={editDraft.city}
                          onChange={(e) =>
                            setEditDraft({
                              ...editDraft,
                              city: e.target.value,
                            })
                          }
                          onKeyDown={(e) => handleUpdateKeyDown(e, z.id)}
                          placeholder="Bamako"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Frais (FCFA) *</Label>
                        <Input
                          type="number"
                          value={editDraft.fee}
                          onChange={(e) =>
                            setEditDraft({
                              ...editDraft,
                              fee: e.target.value,
                            })
                          }
                          onKeyDown={(e) => handleUpdateKeyDown(e, z.id)}
                          min={bounds.min}
                          max={bounds.max}
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">
                          Montant minimum (optionnel)
                        </Label>
                        <Input
                          type="number"
                          value={editDraft.min_order_amount}
                          onChange={(e) =>
                            setEditDraft({
                              ...editDraft,
                              min_order_amount: e.target.value,
                            })
                          }
                          onKeyDown={(e) => handleUpdateKeyDown(e, z.id)}
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">
                          Délai estimé en min (optionnel)
                        </Label>
                        <Input
                          type="number"
                          value={editDraft.estimated_minutes}
                          onChange={(e) =>
                            setEditDraft({
                              ...editDraft,
                              estimated_minutes: e.target.value,
                            })
                          }
                          onKeyDown={(e) => handleUpdateKeyDown(e, z.id)}
                        />
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <label className="inline-flex items-center gap-2 text-sm text-ink-700">
                        <input
                          type="checkbox"
                          checked={editDraft.is_active}
                          onChange={(e) =>
                            setEditDraft({
                              ...editDraft,
                              is_active: e.target.checked,
                            })
                          }
                          className="h-4 w-4 rounded border-ink-300 text-berry-600"
                        />
                        Active
                      </label>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => handleUpdate(z.id)}
                        disabled={isPending}
                      >
                        {isPending ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          'Enregistrer'
                        )}
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setEditingId(null)}
                      >
                        Annuler
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <MapPin className="h-4 w-4 text-berry-600 shrink-0" />
                      <div className="min-w-0">
                        <p className="font-medium text-ink-900 text-sm truncate">
                          {z.name}
                          {city && (
                            <span className="ml-2 text-xs text-ink-500 font-normal">
                              · {city}
                            </span>
                          )}
                          {!z.is_active && (
                            <span className="ml-2 text-xs text-ink-400">
                              (inactive)
                            </span>
                          )}
                        </p>
                        <p className="text-xs text-ink-500">
                          {z.fee.toLocaleString('fr-FR')} F
                          {z.min_order_amount
                            ? ` · min ${z.min_order_amount.toLocaleString(
                                'fr-FR'
                              )} F`
                            : ''}
                          {z.estimated_minutes
                            ? ` · ~${z.estimated_minutes} min`
                            : ''}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => startEdit(z)}
                      >
                        Modifier
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(z.id)}
                        disabled={isPending}
                        aria-label="Supprimer"
                      >
                        <Trash2 className="h-3.5 w-3.5 text-danger-600" />
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {adding && (
        <div className="rounded-lg border border-cream-300 bg-cream-50 p-4 space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label className="text-xs">
                Nom du quartier / de la zone *
              </Label>
              <Input
                value={draft.name}
                onChange={(e) =>
                  setDraft({ ...draft, name: e.target.value })
                }
                onKeyDown={handleCreateKeyDown}
                placeholder="Ex : Hamdallaye, Badalabougou"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Ville / Commune</Label>
              <Input
                value={draft.city}
                onChange={(e) =>
                  setDraft({ ...draft, city: e.target.value })
                }
                onKeyDown={handleCreateKeyDown}
                placeholder="Bamako"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Frais (FCFA) *</Label>
              <Input
                type="number"
                value={draft.fee}
                onChange={(e) =>
                  setDraft({ ...draft, fee: e.target.value })
                }
                onKeyDown={handleCreateKeyDown}
                min={bounds.min}
                max={bounds.max}
                placeholder={`${bounds.min} - ${bounds.max}`}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Montant minimum (optionnel)</Label>
              <Input
                type="number"
                value={draft.min_order_amount}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    min_order_amount: e.target.value,
                  })
                }
                onKeyDown={handleCreateKeyDown}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">
                Délai estimé en min (optionnel)
              </Label>
              <Input
                type="number"
                value={draft.estimated_minutes}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    estimated_minutes: e.target.value,
                  })
                }
                onKeyDown={handleCreateKeyDown}
              />
            </div>
          </div>
          <div className="flex gap-2">
            <Button
              type="button"
              size="sm"
              onClick={handleCreate}
              disabled={isPending}
            >
              {isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                'Ajouter'
              )}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setAdding(false)
                setDraft(EMPTY)
              }}
            >
              Annuler
            </Button>
          </div>
        </div>
      )}

      {zones.length === 0 && !adding && (
        <div className="rounded-lg border border-dashed border-cream-300 bg-cream-100 p-6 text-center text-sm text-ink-500">
          Aucune zone de livraison définie. Ajoutez-en une pour permettre la
          livraison à vos clients.
        </div>
      )}
    </div>
  )
}