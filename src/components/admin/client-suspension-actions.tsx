'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import {
  suspendClientAction,
  reactivateClientAction,
} from '@/actions/admin-clients'

export function ClientSuspensionActions({
  clientId,
  isSuspended,
  reason,
}: {
  clientId: string
  isSuspended: boolean
  reason?: string
}) {
  const [pending, startTransition] = useTransition()
  const [showModal, setShowModal] = useState(false)
  const [reasonInput, setReasonInput] = useState('')
  const [error, setError] = useState('')
  const router = useRouter()

  const handleSuspend = () => {
    if (reasonInput.trim().length < 3) {
      setError('Motif requis (3 caractères min)')
      return
    }
    setError('')
    startTransition(async () => {
      const res = await suspendClientAction(clientId, reasonInput)
      if (res?.error) {
        setError(res.error)
        return
      }
      setShowModal(false)
      setReasonInput('')
      router.refresh()
    })
  }

  const handleReactivate = () => {
    startTransition(async () => {
      const res = await reactivateClientAction(clientId)
      if (res?.error) {
        setError(res.error)
        return
      }
      router.refresh()
    })
  }

  return (
    <>
      {isSuspended ? (
        <Button
          size="sm"
          variant="outline"
          onClick={handleReactivate}
          disabled={pending}
        >
          {pending ? '…' : 'Réactiver'}
        </Button>
      ) : (
        <Button
          size="sm"
          variant="destructive"
          onClick={() => setShowModal(true)}
          disabled={pending}
        >
          Suspendre
        </Button>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 space-y-4 shadow-xl">
            <div>
              <h3 className="font-bold text-ink-900">Suspendre ce client ?</h3>
              <p className="text-xs text-ink-500 mt-1">
                Le client ne pourra plus passer de nouvelles commandes tant
                que le compte reste suspendu.
              </p>
            </div>
            {reason && (
              <p className="text-xs text-ink-500">
                Motif actuel : <span className="italic">{reason}</span>
              </p>
            )}
            <textarea
              placeholder="Motif de la suspension…"
              value={reasonInput}
              onChange={(e) => setReasonInput(e.target.value)}
              rows={3}
              className="w-full rounded-lg border border-cream-300 px-3 py-2 text-sm"
            />
            {error && <p className="text-sm text-danger-600">{error}</p>}
            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => {
                  setShowModal(false)
                  setError('')
                }}
                disabled={pending}
              >
                Annuler
              </Button>
              <Button
                variant="destructive"
                onClick={handleSuspend}
                disabled={pending}
              >
                {pending ? '…' : 'Confirmer'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}