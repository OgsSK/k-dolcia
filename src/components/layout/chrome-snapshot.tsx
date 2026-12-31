'use client'

import { useEffect, useSyncExternalStore } from 'react'
import { Header } from './header'
import { BottomNav } from '@/components/ui/bottom-nav'
import { StickyCart } from '@/components/ui/sticky-cart'
import { clearOfflineData } from '@/lib/recently-viewed'

type HeaderUser = React.ComponentProps<typeof Header>['user']

export interface ChromeSnapshot {
  user: HeaderUser
  cartCount: number
  cartTotal: number
  notificationCount: number
}

const KEY = 'kdolcia-chrome'
const EVT = 'kdolcia-chrome-change'
let lastRaw: string | null = null
let lastValue: ChromeSnapshot | null = null

function read(): ChromeSnapshot | null {
  const raw = localStorage.getItem(KEY)
  if (raw !== lastRaw) {
    lastRaw = raw
    try {
      lastValue = raw ? JSON.parse(raw) : null
    } catch {
      lastValue = null
    }
  }
  return lastValue
}

function subscribe(cb: () => void) {
  window.addEventListener(EVT, cb)
  window.addEventListener('storage', cb)
  return () => {
    window.removeEventListener(EVT, cb)
    window.removeEventListener('storage', cb)
  }
}

export function clearChromeSnapshot() {
  localStorage.removeItem(KEY)
  window.dispatchEvent(new Event(EVT))
}

// Mémorise l'en-tête réel (connexion, panier, notifications) pour l'afficher instantanément
export function ChromeSnapshotWriter({ snapshot }: { snapshot: ChromeSnapshot }) {
  const raw = JSON.stringify(snapshot)
  useEffect(() => {
    if (localStorage.getItem(KEY) !== raw) {
      // Session terminée ou autre compte : on oublie les fiches gardées de l'ancien compte
      const prev = read()?.user
      if (prev && prev.email !== snapshot.user?.email) clearOfflineData()
      localStorage.setItem(KEY, raw)
      window.dispatchEvent(new Event(EVT))
    }
  }, [raw, snapshot.user?.email])
  return null
}

// Affiché pendant le chargement : même en-tête que la dernière fois, sans « déconnexion » visuelle
export function ChromeFallback() {
  const snap = useSyncExternalStore(subscribe, read, () => null)
  return (
    <>
      <Header
        user={snap?.user ?? null}
        cartCount={snap?.cartCount ?? 0}
        notificationCount={snap?.notificationCount ?? 0}
      />
      <BottomNav cartCount={snap?.cartCount ?? 0} isAuthenticated={Boolean(snap?.user)} />
      {snap && <StickyCart itemCount={snap.cartCount} total={snap.cartTotal} />}
    </>
  )
}
