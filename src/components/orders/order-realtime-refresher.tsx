// src/components/orders/order-realtime-refresher.tsx
'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

interface Props {
  orderId: string
}

/**
 * S'abonne aux UPDATE de la commande (paiement validé/refusé, statut changé,
 * remboursement, etc.) et force un refresh de la page côté client.
 *
 * Fallback : si l'utilisateur revient sur l'onglet, on refresh aussi
 * (couvre le cas où le realtime est coupé / onglet en veille).
 */
export function OrderRealtimeRefresher({ orderId }: Props) {
  const router = useRouter()

  useEffect(() => {
    const supabase = createClient()

    const channel = supabase
      .channel(`order-realtime-${orderId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'orders',
          filter: `id=eq.${orderId}`,
        },
        () => {
          router.refresh()
        }
      )
      .subscribe()

    const onVisible = () => {
      if (document.visibilityState === 'visible') router.refresh()
    }
    document.addEventListener('visibilitychange', onVisible)

    return () => {
      supabase.removeChannel(channel)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [orderId, router])

  return null
}