// src/components/pwa/pull-to-refresh-indicator.tsx
'use client'

import { Loader2 } from 'lucide-react'

interface Props {
  pullDistance: number
  isRefreshing: boolean
  threshold?: number
}

export function PullToRefreshIndicator({
  pullDistance,
  isRefreshing,
  threshold = 80,
}: Props) {
  if (pullDistance === 0 && !isRefreshing) return null

  const progress = Math.min(pullDistance / threshold, 1)
  const opacity = Math.min(pullDistance / threshold, 1)

  return (
    <div
      className="fixed top-0 left-0 right-0 z-[100] flex items-center justify-center pointer-events-none"
      style={{
        height: 60,
        paddingTop: 'env(safe-area-inset-top)',
      }}
    >
      <div
        className="flex items-center justify-center rounded-full bg-white shadow-lg border border-cream-300"
        style={{
          width: 36,
          height: 36,
          opacity: isRefreshing ? 1 : opacity,
          transform: `scale(${isRefreshing ? 1 : 0.6 + 0.4 * progress})`,
          transition: 'opacity 150ms ease-out, transform 150ms ease-out',
        }}
      >
        <Loader2
          className={`h-5 w-5 text-berry-600 ${
            isRefreshing || progress >= 1 ? 'animate-spin' : ''
          }`}
          style={
            !isRefreshing && progress < 1
              ? { transform: `rotate(${progress * 180}deg)` }
              : undefined
          }
        />
      </div>
    </div>
  )
}