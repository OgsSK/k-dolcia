// src/components/seller/commission-realtime-refresher.tsx
'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

interface Props {
  sellerId: string
}

/**
 * S'abonne aux changements de commission_payments du vendeur connecté
 * (INSERT / UPDATE / DELETE) et force un refresh de la page côté client.
 *
 * Effet : quand l'admin confirme/rejette un paiement dans un autre onglet,
 * le vendeur voit l'état basculer tout seul — sans recharger.
 */
export function CommissionRealtimeRefresher({ sellerId }: Props) {
  const router = useRouter()

  useEffect(() => {
    const supabase = createClient()

    const channel = supabase
      .channel(`commission-realtime-${sellerId}`)
      .on(
        'postgres_changes',
        {
          event: '*', // INSERT, UPDATE, DELETE
          schema: 'public',
          table: 'commission_payments',
          filter: `seller_id=eq.${sellerId}`,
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
  }, [sellerId, router])

  return null
}