'use client'

import { useEffect, useState } from 'react'
import { RefreshCw, WifiOff, Wifi, X } from 'lucide-react'

type Status = 'online' | 'offline' | 'back'

export function NetworkStatus() {
  const [status, setStatus] = useState<Status>('online')

  useEffect(() => {
    const goOffline = () => setStatus('offline')
    const goOnline = () => setStatus((s) => (s === 'offline' ? 'back' : s))
    if (!navigator.onLine) goOffline()
    window.addEventListener('offline', goOffline)
    window.addEventListener('online', goOnline)
    return () => {
      window.removeEventListener('offline', goOffline)
      window.removeEventListener('online', goOnline)
    }
  }, [])

  if (status === 'online') return null

  const back = status === 'back'

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="network-status-banner"
      className="fixed left-1/2 top-3 z-[60] kd-drop-in"
    >
      <div
        className={
          'flex items-center gap-3 whitespace-nowrap rounded-full py-2 pl-4 pr-2 text-sm font-medium shadow-lg ' +
          (back ? 'bg-success-600 text-white' : 'bg-ink-900 text-white')
        }
      >
        {back ? <Wifi className="h-4 w-4" /> : <WifiOff className="h-4 w-4" />}
        <span data-testid="network-status-text">
          {back ? 'Connexion rétablie' : 'Vous êtes hors ligne'}
        </span>
        {back && (
          <>
            <button
              type="button"
              onClick={() => window.location.reload()}
              data-testid="network-status-reload-button"
              className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-semibold text-success-700 transition-transform active:scale-95"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Recharger
            </button>
            <button
              type="button"
              onClick={() => setStatus('online')}
              aria-label="Fermer"
              data-testid="network-status-close-button"
              className="rounded-full p-1 text-white/80 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </>
        )}
        {!back && <span className="w-2" />}
      </div>
    </div>
  )
}
