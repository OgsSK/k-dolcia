// src/hooks/use-pull-to-refresh.ts
'use client'

import { useEffect, useRef, useState } from 'react'

interface Options {
  onRefresh: () => Promise<void> | void
  threshold?: number
  enabled?: boolean
}

export function usePullToRefresh({
  onRefresh,
  threshold = 80,
  enabled = true,
}: Options) {
  const [pullDistance, setPullDistance] = useState(0)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const isRefreshingRef = useRef(false)
  isRefreshingRef.current = isRefreshing

  useEffect(() => {
    if (!enabled) return
    if (typeof window === 'undefined') return

    let startY: number | null = null
    let isPulling = false
    let currentPull = 0

    const getScrollTop = () =>
      document.body.scrollTop ||
      document.documentElement.scrollTop ||
      window.scrollY ||
      0

    const onTouchStart = (e: TouchEvent) => {
      if (isRefreshingRef.current) return
      if (getScrollTop() > 0) return // pas en haut de page
      startY = e.touches[0].clientY
      isPulling = false
    }

    const onTouchMove = (e: TouchEvent) => {
      if (isRefreshingRef.current || startY === null) return

      // Si l'utilisateur a scrollé entre temps → on annule le geste
      if (getScrollTop() > 0) {
        startY = null
        isPulling = false
        currentPull = 0
        setPullDistance(0)
        return
      }

      const delta = e.touches[0].clientY - startY
      if (delta <= 0) {
        if (isPulling) {
          isPulling = false
          currentPull = 0
          setPullDistance(0)
        }
        return
      }

      isPulling = true
      // Résistance pour un effet naturel (0.5×)
      currentPull = Math.min(delta * 0.5, 120)
      setPullDistance(currentPull)

      if (e.cancelable) e.preventDefault()
    }

    const onTouchEnd = async () => {
      if (isRefreshingRef.current) {
        startY = null
        return
      }

      const shouldRefresh = isPulling && currentPull >= threshold
      startY = null
      isPulling = false
      currentPull = 0
      setPullDistance(0)

      if (shouldRefresh) {
        setIsRefreshing(true)
        try {
          await onRefresh()
        } finally {
          setIsRefreshing(false)
        }
      }
    }

    const onTouchCancel = () => {
      startY = null
      isPulling = false
      currentPull = 0
      setPullDistance(0)
    }

    document.addEventListener('touchstart', onTouchStart, { passive: true })
    document.addEventListener('touchmove', onTouchMove, { passive: false })
    document.addEventListener('touchend', onTouchEnd, { passive: true })
    document.addEventListener('touchcancel', onTouchCancel, { passive: true })

    return () => {
      document.removeEventListener('touchstart', onTouchStart)
      document.removeEventListener('touchmove', onTouchMove)
      document.removeEventListener('touchend', onTouchEnd)
      document.removeEventListener('touchcancel', onTouchCancel)
    }
  }, [enabled, threshold, onRefresh])

  return { pullDistance, isRefreshing }
}