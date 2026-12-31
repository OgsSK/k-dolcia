'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Plus, Trash2, Loader2, MapPin, Edit3, Save, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Alert } from '@/components/ui/alert'
import { cn } from '@/lib/utils'
import {
  createDeliveryZoneAction,
  updateDeliveryZoneAction,
  deleteDeliveryZoneAction,
  toggleDeliveryZoneAction,
} from '@/actions/store'

interface Zone {
  id: string
  name: string
  city: string | null
  fee: number
  min_order_amount: number | null
  estimated_minutes: number | null
  is_active: boolean
}

interface DeliveryZonesManagerProps {
  zones: Zone[]
  acceptsDelivery: boolean
}

export function DeliveryZonesManager({ zones }: DeliveryZonesManagerProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)

  function handleAdd(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    const fd = new FormData(e.currentTarget)

    startTransition(async () => {
      const res = await createDeliveryZoneAction({
        name: fd.get('name'),
        city: fd.get('city') || undefined,
        fee: Number(fd.get('fee')),
        min_order_amount: Number(fd.get('min_order_amount') || 0),
        estimated_minutes: fd.get('estimated_minutes')
          ? Number(fd.get('estimated_minutes'))
          : undefined,
      })
      if (res && 'error' in res) setError(res.error)
      else {
        setShowForm(false)
        router.refresh()
      }
    })
  }

  function handleUpdate(id: string, e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    const fd = new FormData(e.currentTarget)

    startTransition(async () => {
      const res = await updateDeliveryZoneAction(id, {
        name: fd.get('name'),
        city: fd.get('city') || undefined,
        fee: Number(fd.get('fee')),
        min_order_amount: Number(fd.get('min_order_amount') || 0),
        estimated_minutes: fd.get('estimated_minutes')
          ? Number(fd.get('estimated_minutes'))
          : undefined,
      })
      if (res && 'error' in res) setError(res.error)
      else {
        setEditingId(null)
        router.refresh()
      }
    })
  }

  function handleDelete(id: string) {
    setError(null)
    startTransition(async () => {
      const res = await deleteDeliveryZoneAction(id)
      if (res && 'error' in res) setError(res.error)
      else router.refresh()
    })
  }

  function handleToggle(id: string, active: boolean) {
    setError(null)
    startTransition(async () => {
      const res = await toggleDeliveryZoneAction(id, active)
      if (res && 'error' in res) setError(res.error)
      else router.refresh()
    })
  }

  return (
    <div className="space-y-4">
      {error && <Alert variant="danger">{error}</Alert>}

      {zones.length === 0 ? (
        <div className="text-center py-8 text-sm text-ink-500">
          <MapPin className="h-8 w-8 text-ink-300 mx-auto mb-2" />
          Aucune zone de livraison configurée
        </div>
      ) : (
        <div className="space-y-2">
          {zones.map((zone) =>
            editingId === zone.id ? (
              <form
                key={zone.id}
                onSubmit={(e) => handleUpdate(zone.id, e)}
                className="space-y-3 p-4 rounded-lg border border-berry-300 bg-berry-50"
              >
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label>Nom *</Label>
                    <Input
                      name="name"
                      defaultValue={zone.name}
                      required
                      maxLength={80}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Ville</Label>
                    <Input
                      name="city"
                      defaultValue={zone.city ?? ''}
                      maxLength={80}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div className="space-y-1.5">
                    <Label>Frais (FCFA) *</Label>
                    <Input
                      name="fee"
                      type="number"
                      min={0}
                      defaultValue={zone.fee}
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Min. commande (FCFA)</Label>
                    <Input
                      name="min_order_amount"
                      type="number"
                      min={0}
                      defaultValue={zone.min_order_amount ?? 0}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Délai (min)</Label>
                    <Input
                      name="estimated_minutes"
                      type="number"
                      min={0}
                      defaultValue={zone.estimated_minutes ?? ''}
                    />
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button type="submit" size="sm" disabled={isPending}>
                    <Save className="h-4 w-4" /> Enregistrer
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setEditingId(null)}
                    disabled={isPending}
                  >
                    <X className="h-4 w-4" /> Annuler
                  </Button>
                </div>
              </form>
            ) : (
              <div
                key={zone.id}
                className={cn(
                  'flex items-center justify-between gap-3 p-3 rounded-lg border bg-white',
                  zone.is_active
                    ? 'border-cream-300'
                    : 'border-cream-300 opacity-60'
                )}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-medium text-ink-900">
                      {zone.name}
                    </span>
                    {zone.city && (
                      <span className="text-xs text-ink-400">
                        · {zone.city}
                      </span>
                    )}
                    {!zone.is_active && (
                      <Badge variant="neutral">Inactive</Badge>
                    )}
                  </div>
                  <p className="text-xs text-ink-500 mt-1">
                    {zone.fee.toLocaleString('fr-FR')} FCFA
                    {zone.min_order_amount && zone.min_order_amount > 0 && (
                      <> · Min {zone.min_order_amount.toLocaleString('fr-FR')} F</>
                    )}
                    {zone.estimated_minutes && (
                      <> · ~{zone.estimated_minutes} min</>
                    )}
                  </p>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer text-xs text-ink-600 mr-1">
                    <input
                      type="checkbox"
                      checked={zone.is_active}
                      onChange={(e) => handleToggle(zone.id, e.target.checked)}
                      disabled={isPending}
                      className="h-4 w-4 accent-berry-600"
                    />
                    Active
                  </label>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => setEditingId(zone.id)}
                    disabled={isPending}
                    aria-label="Modifier"
                  >
                    <Edit3 className="h-4 w-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => handleDelete(zone.id)}
                    disabled={isPending}
                    className="text-danger-600 hover:bg-danger-50"
                    aria-label="Supprimer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )
          )}
        </div>
      )}

      {!showForm ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setShowForm(true)}
        >
          <Plus className="h-4 w-4" /> Ajouter une zone
        </Button>
      ) : (
        <form
          onSubmit={handleAdd}
          className="space-y-3 p-4 rounded-lg border border-berry-200 bg-berry-50"
        >
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="new-name">Nom de la zone *</Label>
              <Input
                id="new-name"
                name="name"
                placeholder="Hamdallaye, Badalabougou..."
                required
                maxLength={80}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="new-city">Ville</Label>
              <Input
                id="new-city"
                name="city"
                placeholder="Bamako"
                maxLength={80}
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="new-fee">Frais (FCFA) *</Label>
              <Input
                id="new-fee"
                name="fee"
                type="number"
                min={0}
                placeholder="1000"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="new-min">Min. commande</Label>
              <Input
                id="new-min"
                name="min_order_amount"
                type="number"
                min={0}
                placeholder="5000"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="new-minutes">Délai (min)</Label>
              <Input
                id="new-minutes"
                name="estimated_minutes"
                type="number"
                min={0}
                placeholder="30"
              />
            </div>
          </div>
          <div className="flex gap-2">
            <Button type="submit" size="sm" disabled={isPending}>
              {isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              Ajouter
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setShowForm(false)}
              disabled={isPending}
            >
              Annuler
            </Button>
          </div>
        </form>
      )}
    </div>
  )
}