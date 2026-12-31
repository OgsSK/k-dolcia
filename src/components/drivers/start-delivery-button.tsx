'use client'

import { useTransition } from 'react'
import { Truck, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { startDeliveryByDriverAction } from '@/actions/driver-orders'

export function StartDeliveryButton({ orderId }: { orderId: string }) {
  const [isPending, startTransition] = useTransition()

  function handleClick() {
    startTransition(async () => {
      const res = await startDeliveryByDriverAction({ orderId })
      if (res && 'error' in res) {
        alert(res.error)
        return
      }
    })
  }

  return (
    <Button onClick={handleClick} disabled={isPending}>
      {isPending ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <Truck className="h-4 w-4" />
      )}
      Je pars en livraison
    </Button>
  )
}