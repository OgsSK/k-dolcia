'use client'

import { useEffect } from 'react'

export function ServiceWorkerRegister() {
  useEffect(() => {
    if (typeof window === 'undefined') return
    if (!('serviceWorker' in navigator)) return

    // ✅ En développement : un ancien SW (installé lors d'un build prod local)
    //    peut servir d'anciens chunks/HTML. On le désinscrit, on purge les
    //    caches, puis on recharge une seule fois.
    if (process.env.NODE_ENV !== 'production') {
      let cancelled = false
      ;(async () => {
        try {
          const regs = await navigator.serviceWorker.getRegistrations()
          let didSomething = false
          if (regs.length > 0) {
            await Promise.all(regs.map((r) => r.unregister()))
            didSomething = true
          }
          if ('caches' in window) {
            const keys = await caches.keys()
            if (keys.length > 0) {
              await Promise.all(keys.map((k) => caches.delete(k)))
              didSomething = true
            }
          }
          if (!cancelled && didSomething) {
            window.location.reload()
          }
        } catch (err) {
          console.warn('[SW] dev cleanup failed:', err)
        }
      })()
      return () => {
        cancelled = true
      }
    }

    // ✅ Production : enregistrement + mise à jour agressive
    let refreshing = false
    const onControllerChange = () => {
      if (refreshing) return
      refreshing = true
      window.location.reload()
    }
    navigator.serviceWorker.addEventListener(
      'controllerchange',
      onControllerChange
    )

    navigator.serviceWorker
      .register('/sw.js', { scope: '/', updateViaCache: 'none' })
      .then((reg) => {
        // Force la vérification d'une nouvelle version au chargement
        reg.update().catch(() => {})
      })
      .catch((err) => {
        console.error('[SW] registration failed:', err)
      })

    return () => {
      navigator.serviceWorker.removeEventListener(
        'controllerchange',
        onControllerChange
      )
    }
  }, [])

  return null
}