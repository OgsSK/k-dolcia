'use client'

import { useState, useTransition } from 'react'
import { Eye, EyeOff, Gift, Loader2, Percent } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  setSellerVisibilityAction,
  setStoreCommissionExemptAction,
  setStoreCommissionRateAction,
} from '@/actions/commission-admin'

interface Props {
  storeId: string
  sellerId: string
  storeName: string
  exempt: boolean
  hidden: boolean
  rate: number | null
  defaultRate: number
}

export function StoreCommissionControls({ storeId, sellerId, storeName, exempt, hidden, rate, defaultRate }: Props) {
  const [rateInput, setRateInput] = useState(rate === null ? '' : String(rate))
  const [isPending, startTransition] = useTransition()
  const [msg, setMsg] = useState<string | null>(null)

  const run = (fn: () => Promise<{ error: string } | { success: true; message?: string }>) => {
    setMsg(null)
    startTransition(async () => {
      const res = await fn()
      setMsg('error' in res ? res.error : res.message ?? null)
    })
  }

  const toggleExempt = () => {
    if (!exempt) {
      const note = window.prompt(
        `Rendre « ${storeName} » gratuite (sans commission) ?\nLes commandes pas encore livrées seront recalculées.\n\nNote interne (optionnel) :`,
        ''
      )
      if (note === null) return
      run(() => setStoreCommissionExemptAction(storeId, true, note))
    } else {
      if (!window.confirm(`Réappliquer la commission à « ${storeName} » ?\nLes commandes pas encore livrées seront recalculées.`)) return
      run(() => setStoreCommissionExemptAction(storeId, false))
    }
  }

  const toggleVisibility = () => {
    const q = hidden
      ? `Réafficher « ${storeName} » sur la plateforme ?`
      : `Masquer « ${storeName} » de la plateforme pour impayé ?\nLe vendeur sera prévenu.`
    if (!window.confirm(q)) return
    run(() => setSellerVisibilityAction(sellerId, hidden))
  }

  const saveRate = (value: number | null) => run(() => setStoreCommissionRateAction(storeId, value))

  return (
    <div className="flex flex-col items-stretch gap-2 sm:items-end">
      {!exempt && (
        <div className="flex flex-wrap items-center gap-1.5">
          <label htmlFor={`rate-${storeId}`} className="text-xs text-ink-500">Taux</label>
          <input
            id={`rate-${storeId}`}
            type="number"
            min={0}
            max={100}
            step={0.5}
            inputMode="decimal"
            value={rateInput}
            placeholder={`${defaultRate} (défaut)`}
            onChange={(e) => setRateInput(e.target.value)}
            data-testid={`store-rate-input-${storeId}`}
            className="h-8 w-28 rounded-md border border-cream-300 bg-white px-2 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-berry-500"
          />
          <span className="text-xs text-ink-500">%</span>
          <Button
            size="sm"
            variant="outline"
            disabled={isPending || rateInput === '' || Number(rateInput) === rate}
            onClick={() => saveRate(Number(rateInput))}
            data-testid={`store-rate-save-${storeId}`}
          >
            Enregistrer
          </Button>
          {rate !== null && (
            <Button
              size="sm"
              variant="ghost"
              disabled={isPending}
              onClick={() => {
                setRateInput('')
                saveRate(null)
              }}
              data-testid={`store-rate-reset-${storeId}`}
            >
              Par défaut
            </Button>
          )}
        </div>
      )}
      <div className="grid grid-cols-2 gap-1.5 sm:flex sm:flex-wrap">
        <Button
          size="sm"
          variant={exempt ? 'outline' : 'secondary'}
          onClick={toggleExempt}
          disabled={isPending}
          data-testid={`store-exempt-toggle-${storeId}`}
        >
          {isPending ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : exempt ? (
            <Percent className="h-3.5 w-3.5" />
          ) : (
            <Gift className="h-3.5 w-3.5" />
          )}
          {exempt ? 'Réappliquer la commission' : 'Rendre gratuite'}
        </Button>
        <Button
          size="sm"
          variant={hidden ? 'primary' : 'outline'}
          onClick={toggleVisibility}
          disabled={isPending}
          data-testid={`store-visibility-toggle-${storeId}`}
        >
          {hidden ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
          {hidden ? 'Réafficher' : 'Masquer'}
        </Button>
      </div>
      {msg && (
        <p className="text-xs text-ink-500" data-testid={`store-commission-msg-${storeId}`}>
          {msg}
        </p>
      )}
    </div>
  )
}
