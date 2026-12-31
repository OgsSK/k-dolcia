'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import {
  CheckCircle2,
  XCircle,
  Loader2,
  Play,
  Package,
  Truck,
  Home,
  ArrowRight,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Alert } from '@/components/ui/alert'
import {
  acceptOrderAction,
  rejectOrderAction,
  advanceOrderAction,
  type OrderActionState,
} from '@/actions/orders-seller'
import {
  getNextActionLabel,
  getNextStatus,
  type OrderStatus,
  type DeliveryMode,
} from '@/lib/orders/state-machine'

interface Props {
  orderId: string
  status: string
  deliveryMode: string
}

export function OrderActions({ orderId, status, deliveryMode }: Props) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [mode, setMode] = useState<'idle' | 'reject'>('idle')
  const [reason, setReason] = useState('')
  const [feedback, setFeedback] = useState<
    { type: 'error' | 'success'; msg: string } | null
  >(null)

  const current = status as OrderStatus
  const dm = deliveryMode as DeliveryMode

  function handleAction(fn: () => Promise<OrderActionState>) {
    setFeedback(null)
    startTransition(async () => {
      const res = await fn()
      if (res && 'error' in res) {
        setFeedback({ type: 'error', msg: res.error })
      } else if (res && 'success' in res) {
        setFeedback({ type: 'success', msg: 'Mis à jour' })
        router.refresh()
        setTimeout(() => setFeedback(null), 2500)
      }
    })
  }

  const nextStatus = getNextStatus(current, dm)
  const nextLabel = getNextActionLabel(current, dm)

  // ============================================================
  // awaiting_payment : la vérification se fait dans PaymentVerificationPanel
  // On n'affiche rien ici (pas de boutons dans la carte Actions)
  // ============================================================
  if (current === 'awaiting_payment') {
    return (
      <p className="text-sm text-ink-500">
        La vérification du paiement se fait dans le panneau dédié ci-dessus.
      </p>
    )
  }

  return (
    <div className="space-y-3">
      {feedback && (
        <Alert variant={feedback.type === 'error' ? 'danger' : 'success'}>
          {feedback.msg}
        </Alert>
      )}

      {/* ===== pending_confirmation → Accepter / Refuser ===== */}
      {current === 'pending_confirmation' && (
        <>
          {mode === 'idle' ? (
            <div className="flex gap-2 flex-wrap">
              <Button
                onClick={() =>
                  handleAction(() => acceptOrderAction(orderId))
                }
                disabled={isPending}
                size="sm"
              >
                {isPending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                )}
                Accepter
              </Button>
              <Button
                variant="outline"
                onClick={() => setMode('reject')}
                disabled={isPending}
                size="sm"
              >
                <XCircle className="h-3.5 w-3.5" />
                Refuser
              </Button>
            </div>
          ) : (
            <div className="space-y-2">
              <Textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Motif du refus (visible par le client)..."
                rows={3}
              />
              <div className="flex gap-2">
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() =>
                    handleAction(() => rejectOrderAction(orderId, reason))
                  }
                  disabled={isPending || !reason.trim()}
                >
                  {isPending ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    'Confirmer le refus'
                  )}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setMode('idle')
                    setReason('')
                  }}
                  disabled={isPending}
                >
                  Annuler
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      {/* ===== Toutes les autres transitions via advanceOrderAction ===== */}
      {current !== 'pending_confirmation' &&
        current !== 'awaiting_payment' &&
        nextStatus !== null &&
        nextLabel !== null && (
          <div>
            <Button
              onClick={() =>
                handleAction(() => advanceOrderAction(orderId))
              }
              disabled={isPending}
              size="sm"
            >
              {isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <ActionIcon status={current} deliveryMode={dm} />
              )}
              {nextLabel}
            </Button>
          </div>
        )}

      {/* ===== Terminal ===== */}
      {(current === 'completed' ||
        current === 'refused' ||
        current === 'cancelled' ||
        current === 'refund_in_progress' ||
        current === 'refunded') && (
        <p className="text-sm text-ink-500">
          Aucune action possible sur cette commande.
        </p>
      )}
    </div>
  )
}

// ============================================================
// Icône contextuelle selon le statut
// ============================================================

function ActionIcon({
  status,
  deliveryMode,
}: {
  status: OrderStatus
  deliveryMode: DeliveryMode
}) {
  switch (status) {
    case 'accepted':
      return <Play className="h-3.5 w-3.5" />
    case 'preparing':
      return deliveryMode === 'click_and_collect' ? (
        <Package className="h-3.5 w-3.5" />
      ) : (
        <Package className="h-3.5 w-3.5" />
      )
    case 'ready_for_pickup':
      return <Home className="h-3.5 w-3.5" />
    case 'awaiting_delivery':
      return <Truck className="h-3.5 w-3.5" />
    case 'in_delivery':
      return <CheckCircle2 className="h-3.5 w-3.5" />
    case 'delivered':
      return <ArrowRight className="h-3.5 w-3.5" />
    default:
      return <ArrowRight className="h-3.5 w-3.5" />
  }
}