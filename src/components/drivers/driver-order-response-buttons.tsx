'use client'

import { useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Check, X, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  acceptDriverOrderAction,
  refuseDriverOrderAction,
} from '@/actions/driver-orders'

interface Props {
  orderId: string
}

export function DriverOrderResponseButtons({ orderId }: Props) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()

  function accept() {
    startTransition(async () => {
      const res = await acceptDriverOrderAction({ orderId })
      if (res && 'error' in res) {
        alert(res.error)
        return
      }
      router.refresh()
    })
  }

  function refuse() {
    const reason = window.prompt(
      'Raison du refus (optionnel — ex. trop loin, indisponible) :'
    )
    if (reason === null) return

    startTransition(async () => {
      const res = await refuseDriverOrderAction({ orderId, reason })
      if (res && 'error' in res) {
        alert(res.error)
        return
      }
      router.push('/livreur')
    })
  }

  return (
    <div className="flex gap-2 flex-wrap">
      <Button onClick={accept} disabled={pending}>
        {pending ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Check className="h-4 w-4" />
        )}
        J’accepte
      </Button>
      <Button variant="outline" onClick={refuse} disabled={pending}>
        <X className="h-4 w-4" />
        Je refuse
      </Button>
    </div>
  )
}