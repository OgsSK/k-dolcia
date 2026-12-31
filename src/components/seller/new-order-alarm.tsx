'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { BellRing, Volume2, VolumeX } from 'lucide-react'

const POLL_MS = 20000
const PREF_KEY = 'kdolcia-order-sound'

// Sonnerie « nouvelle commande » synthétisée (aucun fichier à charger)
function ring(ctx: AudioContext) {
  const notes = [880, 1175, 1568, 1175, 1568]
  notes.forEach((f, i) => {
    const t = ctx.currentTime + i * 0.16
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'triangle'
    osc.frequency.value = f
    gain.gain.setValueAtTime(0.0001, t)
    gain.gain.exponentialRampToValueAtTime(0.5, t + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.15)
    osc.connect(gain).connect(ctx.destination)
    osc.start(t)
    osc.stop(t + 0.16)
  })
  navigator.vibrate?.([300, 100, 300])
}

export function NewOrderAlarm() {
  const ctxRef = useRef<AudioContext | null>(null)
  const [enabled, setEnabled] = useState(true)
  const [unlocked, setUnlocked] = useState(false)
  const [pending, setPending] = useState(0)
  const [isSeller, setIsSeller] = useState(false)

  useEffect(() => {
    setEnabled(localStorage.getItem(PREF_KEY) !== 'off')
    const unlock = () => {
      ctxRef.current ??= new AudioContext()
      ctxRef.current.resume().then(() => setUnlocked(ctxRef.current?.state === 'running'))
    }
    window.addEventListener('pointerdown', unlock)
    window.addEventListener('keydown', unlock)
    return () => {
      window.removeEventListener('pointerdown', unlock)
      window.removeEventListener('keydown', unlock)
    }
  }, [])

  const check = useCallback(async () => {
    if (document.visibilityState !== 'visible') return
    const res = await fetch('/api/seller/pending-orders', { cache: 'no-store' }).catch(() => null)
    if (!res?.ok) return
    const { count, seller } = await res.json()
    setPending(count)
    setIsSeller(Boolean(seller))
    if (count > 0 && enabled && ctxRef.current?.state === 'running') ring(ctxRef.current)
  }, [enabled])

  useEffect(() => {
    check()
    const id = setInterval(check, POLL_MS)
    document.addEventListener('visibilitychange', check)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', check)
    }
  }, [check])

  const toggle = () => {
    const next = !enabled
    setEnabled(next)
    localStorage.setItem(PREF_KEY, next ? 'on' : 'off')
    if (next && ctxRef.current) ring(ctxRef.current)
  }

  if (!isSeller || (pending === 0 && unlocked)) return null

  return (
    <div className="fixed right-4 top-20 z-40 flex items-center gap-2 print-hide" data-testid="new-order-alarm">
      {pending > 0 && (
        <Link
          href="/vendeur/commandes"
          className="inline-flex items-center gap-1.5 rounded-full bg-berry-600 px-3 py-1.5 text-xs font-semibold text-white shadow-lg animate-pulse"
          data-testid="new-order-alarm-link"
        >
          <BellRing className="h-3.5 w-3.5" />
          {pending} commande{pending > 1 ? 's' : ''} à accepter
        </Link>
      )}
      <button
        type="button"
        onClick={toggle}
        aria-label={enabled ? 'Couper la sonnerie' : 'Activer la sonnerie'}
        title={!unlocked && enabled ? 'Touchez l’écran une fois pour autoriser la sonnerie' : undefined}
        className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-cream-300 bg-white text-ink-700 shadow"
        data-testid="new-order-alarm-sound-toggle"
      >
        {enabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
      </button>
    </div>
  )
}
