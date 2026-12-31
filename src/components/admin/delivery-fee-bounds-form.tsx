// src/components/admin/delivery-fee-bounds-form.tsx

'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Save, Loader2, Truck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Alert } from '@/components/ui/alert'
import { updateSettingAction } from '@/actions/admin-settings'

interface Props {
  min: number
  max: number
}

export function DeliveryFeeBoundsForm({ min: initialMin, max: initialMax }: Props) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [min, setMin] = useState(String(initialMin))
  const [max, setMax] = useState(String(initialMax))
  const [state, setState] = useState<
    { type: 'error' | 'success'; msg: string } | null
  >(null)

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setState(null)

    const minN = Number(min)
    const maxN = Number(max)

    if (!Number.isFinite(minN) || !Number.isFinite(maxN)) {
      setState({ type: 'error', msg: 'Valeurs invalides' })
      return
    }
    if (minN < 0 || maxN <= 0) {
      setState({ type: 'error', msg: 'Les bornes doivent être positives' })
      return
    }
    if (minN >= maxN) {
      setState({
        type: 'error',
        msg: 'Le minimum doit être inférieur au maximum',
      })
      return
    }

    startTransition(async () => {
      const res = await updateSettingAction('delivery_fee_bounds', {
        min: minN,
        max: maxN,
      })
      if (res && 'error' in res) {
        setState({ type: 'error', msg: res.error })
      } else {
        setState({
          type: 'success',
          msg: 'Bornes mises à jour. Les vendeurs les voient dès leur prochaine visite.',
        })
        router.refresh()
        setTimeout(() => setState(null), 4000)
      }
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {state && (
        <Alert variant={state.type === 'error' ? 'danger' : 'success'}>
          {state.msg}
        </Alert>
      )}

      <div className="flex items-start gap-3">
        <div className="h-10 w-10 rounded-lg bg-berry-50 flex items-center justify-center shrink-0">
          <Truck className="h-5 w-5 text-berry-600" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-medium text-ink-900">
            Bornes de frais de livraison
          </p>
          <p className="text-xs text-ink-500 mt-0.5">
            Définissent la fourchette autorisée pour les zones de livraison
            de toutes les boutiques. Un vendeur ne peut pas saisir un frais
            en dehors de ces bornes.
          </p>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="bounds_min">Minimum (FCFA) *</Label>
          <Input
            id="bounds_min"
            type="number"
            min={0}
            max={100000}
            value={min}
            onChange={(e) => setMin(e.target.value)}
            required
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="bounds_max">Maximum (FCFA) *</Label>
          <Input
            id="bounds_max"
            type="number"
            min={1}
            max={100000}
            value={max}
            onChange={(e) => setMax(e.target.value)}
            required
          />
        </div>
      </div>

      <p className="text-xs text-ink-400">
        Exemple : min 500 · max 5000 → un vendeur pourra proposer des frais
        entre 500 F et 5 000 F dans ses zones de livraison.
      </p>

      <Button type="submit" disabled={isPending}>
        {isPending ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" /> Enregistrement…
          </>
        ) : (
          <>
            <Save className="h-4 w-4" /> Enregistrer les bornes
          </>
        )}
      </Button>
    </form>
  )
}