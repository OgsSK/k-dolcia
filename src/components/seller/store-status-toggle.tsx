'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { CheckCircle2, XCircle, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Alert } from '@/components/ui/alert'
import { toggleStoreOpenAction } from '@/actions/store'

interface StoreStatusToggleProps {
  isOpen: boolean
}

export function StoreStatusToggle({ isOpen }: StoreStatusToggleProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  function toggle(open: boolean) {
    setError(null)
    startTransition(async () => {
      const res = await toggleStoreOpenAction(open)
      if (res && 'error' in res) setError(res.error)
      else router.refresh()
    })
  }

  return (
    <div className="space-y-3">
      {error && <Alert variant="danger">{error}</Alert>}

      <div className="flex items-center gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          {isOpen ? (
            <CheckCircle2 className="h-5 w-5 text-success-600" />
          ) : (
            <XCircle className="h-5 w-5 text-ink-400" />
          )}
          <span className="text-sm font-medium text-ink-900">
            Statut actuel :{' '}
            <span
              className={
                isOpen ? 'text-success-600' : 'text-ink-500'
              }
            >
              {isOpen ? 'Ouverte' : 'Fermée'}
            </span>
          </span>
        </div>

        <Button
          type="button"
          size="sm"
          variant={isOpen ? 'outline' : 'primary'}
          onClick={() => toggle(!isOpen)}
          disabled={isPending}
        >
          {isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : isOpen ? (
            'Fermer la boutique'
          ) : (
            'Ouvrir la boutique'
          )}
        </Button>
      </div>

      <p className="text-xs text-ink-400">
        {isOpen
          ? 'Les clients peuvent commander. Vous pouvez fermer temporairement à tout moment.'
          : 'Les clients ne peuvent pas commander pour le moment.'}
      </p>
    </div>
  )
}