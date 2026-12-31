'use client'

// Outils PWA côté navigateur : installation + notifications push

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

declare global {
  interface Window {
    __kdInstallEvt?: BeforeInstallPromptEvent | null
  }
}

export const PWA_EVENT = 'kdolcia-pwa-change'

export function isStandalone() {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as any).standalone === true
  )
}

export function isIOS() {
  return /iphone|ipad|ipod/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
}

// À appeler le plus tôt possible : garde l'événement d'installation pour plus tard
export function captureInstallEvent() {
  if (typeof window === 'undefined' || (window as any).__kdInstallListening) return
  ;(window as any).__kdInstallListening = true
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    window.__kdInstallEvt = e as BeforeInstallPromptEvent
    window.dispatchEvent(new Event(PWA_EVENT))
  })
  window.addEventListener('appinstalled', () => {
    window.__kdInstallEvt = null
    window.dispatchEvent(new Event(PWA_EVENT))
  })
}

export function canPromptInstall() {
  return Boolean(window.__kdInstallEvt)
}

export async function promptInstall() {
  const evt = window.__kdInstallEvt
  if (!evt) return false
  await evt.prompt()
  const { outcome } = await evt.userChoice
  window.__kdInstallEvt = null
  window.dispatchEvent(new Event(PWA_EVENT))
  return outcome === 'accepted'
}

// ===== Push =====

export function isPushSupported() {
  return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
}

function urlBase64ToUint8Array(base64: string) {
  const padding = '='.repeat((4 - (base64.length % 4)) % 4)
  const raw = atob((base64 + padding).replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)))
}

export async function getPushSubscription() {
  if (!isPushSupported()) return null
  const reg = await navigator.serviceWorker.ready
  return reg.pushManager.getSubscription()
}

export async function enablePush(): Promise<'enabled' | 'denied' | 'unsupported' | 'error'> {
  if (!isPushSupported()) return 'unsupported'
  const permission = await Notification.requestPermission()
  if (permission !== 'granted') return 'denied'
  try {
    const reg = await navigator.serviceWorker.ready
    const { publicKey } = await fetch('/api/push').then((r) => r.json())
    const sub =
      (await reg.pushManager.getSubscription()) ??
      (await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey),
      }))
    const res = await fetch('/api/push?test=1', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(sub.toJSON()),
    })
    window.dispatchEvent(new Event(PWA_EVENT))
    return res.ok ? 'enabled' : 'error'
  } catch (e) {
    console.error('[push] enable failed', e)
    return 'error'
  }
}

export async function disablePush() {
  const sub = await getPushSubscription()
  if (sub) {
    await fetch('/api/push', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ endpoint: sub.endpoint }),
    }).catch(() => {})
    await sub.unsubscribe()
  }
  window.dispatchEvent(new Event(PWA_EVENT))
}

// Réabonne silencieusement un appareil déjà autorisé (ex. après reconnexion)
export async function syncPushSubscription() {
  if (!isPushSupported() || Notification.permission !== 'granted') return
  const sub = await getPushSubscription()
  if (!sub) return
  await fetch('/api/push', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(sub.toJSON()),
  }).catch(() => {})
}
