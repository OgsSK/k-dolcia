'use client'

import { useEffect } from 'react'
import { clearOfflineData } from '@/lib/recently-viewed'

const FLAG = 'kd_clear_offline'

// Après une déconnexion, efface les fiches et l'historique gardés sur l'appareil
export function OfflineDataGuard() {
  useEffect(() => {
    if (!document.cookie.split('; ').some((c) => c === `${FLAG}=1`)) return
    document.cookie = `${FLAG}=; Max-Age=0; path=/`
    clearOfflineData()
  }, [])

  return null
}
