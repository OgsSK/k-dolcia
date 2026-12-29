'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import {
  CheckCircle2,
  XCircle,
  ChefHat,
  PackageCheck,
  Truck,
  Package,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Alert } from '@/components/ui/alert'
import {
  acceptOrderAction,
  refuseOrderAction,
  startPreparingAction,
  markReadyAction,
  markInDeliveryAction,
  markDeliveredAction,
} from '@/actions/seller-orders'

interface OrderActionsProps {
  orderId: string
  status: string
  deliveryMode: string
}

export function OrderActions({
  orderId,
  status,
  deliveryMode,
}: OrderActionsProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [refuseMode, setRefuseMode] = useState(false)
  const [reason, setReason] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  function run(action: () => Promise<any>, successMsg: string) {
    setError(null)
    setSuccess(null)
    startTransition(async () => {
      const res = await action()
      if (res && 'error' in res) {
        setError(res.error)
      } else {
        setSuccess(successMsg)
        setRefuseMode(false)
        setReason('')
        router.refresh()
      }
    })
  }

  // ===== Pending =====
  if (status === 'pending_confirmation') {
    if (refuseMode) {
      return (
        <div className="space-y-3">
          {error && <Alert variant="danger">{error}</Alert>}
          <Textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Motif du refus (visible par le client)..."
            rows={3}
          />
          <div className="flex gap-2">
            <Button
              variant="danger"
              disabled={isPending || !reason.trim()}
              onClick={() =>
                run(
                  () => refuseOrderAction(orderId, reason),
                  'Commande refusée'
                )
              }
            >
              Confirmer le refus
            </Button>
            <Button
              variant="ghost"
              disabled={isPending}
              onClick={() => {
                setRefuseMode(false)
                setReason('')
                setError(null)
              }}
            >
              Annuler
            </Button>
          </div>
        </div>
      )
    }

    return (
      <div className="space-y-3">
        {error && <Alert variant="danger">{error}</Alert>}
        {success && <Alert variant="success">{success}</Alert>}
        <div className="flex gap-2 flex-wrap">
          <Button
            disabled={isPending}
            onClick={() =>
              run(() => acceptOrderAction(orderId), 'Commande acceptée')
            }
          >
            <CheckCircle2 className="h-4 w-4" />
            Accepter la commande
          </Button>
          <Button
            variant="outline"
            disabled={isPending}
            onClick={() => setRefuseMode(true)}
            className="text-red-600 border-red-200 hover:bg-red-50"
          >
            <XCircle className="h-4 w-4" />
            Refuser
          </Button>
        </div>
      </div>
    )
  }

  // ===== Accepted → start preparing =====
  if (status === 'accepted') {
    return (
      <div className="space-y-3">
        {error && <Alert variant="danger">{error}</Alert>}
        {success && <Alert variant="success">{success}</Alert>}
        <Button
          disabled={isPending}
          onClick={() =>
            run(
              () => startPreparingAction(orderId),
              'Préparation démarrée'
            )
          }
        >
          <ChefHat className="h-4 w-4" />
          Démarrer la préparation
        </Button>
      </div>
    )
  }

  // ===== Preparing → mark ready =====
  if (status === 'preparing') {
    const isPickup = deliveryMode === 'click_and_collect'
    return (
      <div className="space-y-3">
        {error && <Alert variant="danger">{error}</Alert>}
        {success && <Alert variant="success">{success}</Alert>}
        <Button
          disabled={isPending}
          onClick={() =>
            run(
              () => markReadyAction(orderId),
              isPickup
                ? 'Commande prête pour retrait'
                : 'Commande prête pour livraison'
            )
          }
        >
          <PackageCheck className="h-4 w-4" />
          Marquer comme {isPickup ? 'prête au retrait' : 'prête'}
        </Button>
      </div>
    )
  }

  // ===== Ready for pickup → mark delivered =====
  if (status === 'ready_for_pickup') {
    return (
      <div className="space-y-3">
        {error && <Alert variant="danger">{error}</Alert>}
        {success && <Alert variant="success">{success}</Alert>}
        <Button
          disabled={isPending}
          onClick={() =>
            run(
              () => markDeliveredAction(orderId),
              'Commande marquée récupérée'
            )
          }
        >
          <Package className="h-4 w-4" />
          Client a récupéré sa commande
        </Button>
      </div>
    )
  }

  // ===== Awaiting delivery → start delivery =====
  if (status === 'awaiting_delivery') {
    return (
      <div className="space-y-3">
        {error && <Alert variant="danger">{error}</Alert>}
        {success && <Alert variant="success">{success}</Alert>}
        <Button
          disabled={isPending}
          onClick={() =>
            run(
              () => markInDeliveryAction(orderId),
              'Commande en livraison'
            )
          }
        >
          <Truck className="h-4 w-4" />
          Démarrer la livraison
        </Button>
      </div>
    )
  }

  // ===== In delivery → mark delivered =====
  if (status === 'in_delivery') {
    return (
      <div className="space-y-3">
        {error && <Alert variant="danger">{error}</Alert>}
        {success && <Alert variant="success">{success}</Alert>}
        <Button
          disabled={isPending}
          onClick={() =>
            run(
              () => markDeliveredAction(orderId),
              'Commande livrée'
            )
          }
        >
          <Package className="h-4 w-4" />
          Marquer comme livrée
        </Button>
      </div>
    )
  }

  // ===== Done / refused / cancelled =====
  return (
    <Alert variant="info">
      Cette commande est terminée. Aucune action n&apos;est disponible.
    </Alert>
  )
}