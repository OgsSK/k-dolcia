'use client'

import { useState, useTransition } from 'react'
import { Eye, EyeOff, Gift, Loader2, Percent } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  setSellerVisibilityAction,
  setStoreCommissionExemptAction,
} from '@/actions/commission-admin'

interface Props {
  storeId: string
  sellerId: string
  storeName: string
  exempt: boolean
  hidden: boolean
}

export function StoreCommissionControls({ storeId, sellerId, storeName, exempt, hidden }: Props) {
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

  return (
    <div className="flex flex-col items-stretch gap-1.5 sm:items-end">
      <div className="flex flex-wrap gap-1.5">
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
