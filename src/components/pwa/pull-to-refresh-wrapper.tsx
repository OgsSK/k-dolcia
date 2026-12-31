// src/components/pwa/pull-to-refresh-wrapper.tsx
'use client'

import { ReactNode, useCallback, useEffect, useState } from 'react'
import { usePullToRefresh } from '@/hooks/use-pull-to-refresh'
import { PullToRefreshIndicator } from './pull-to-refresh-indicator'

export function PullToRefreshWrapper({ children }: { children: ReactNode }) {
  const [isStandalone, setIsStandalone] = useState(false)

  useEffect(() => {
    // Actif UNIQUEMENT en PWA installée (icône écran d'accueil).
    // En Safari/Chrome normal, le navigateur a déjà son pull-to-refresh natif.
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      // @ts-expect-error - flag iOS Safari
      window.navigator.standalone === true
    setIsStandalone(standalone)
  }, [])

  const handleRefresh = useCallback(async () => {
    // Rechargement complet → garantit que toutes les données sont fraîches
    // (utile pour les pages 'use cache' comme /produits/[slug]).
    window.location.reload()
    // Laisse 500ms au spinner pour être visible avant que la page ne change.
    await new Promise((r) => setTimeout(r, 500))
  }, [])

  const { pullDistance, isRefreshing } = usePullToRefresh({
    onRefresh: handleRefresh,
    threshold: 80,
    enabled: isStandalone,
  })

  return (
    <>
      <PullToRefreshIndicator
        pullDistance={pullDistance}
        isRefreshing={isRefreshing}
        threshold={80}
      />
      {children}
    </>
  )
}