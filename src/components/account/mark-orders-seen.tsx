'use client'

import { useEffect } from 'react'
import { markOrdersAsSeenAction } from '@/actions/account-orders'

export function MarkOrdersSeen() {
  useEffect(() => {
    // Fire-and-forget : on marque comme vu dès l'ouverture de la page
    markOrdersAsSeenAction().catch(() => {})
  }, [])
  return null
}