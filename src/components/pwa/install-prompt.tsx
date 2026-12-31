'use client'

import { useEffect, useState } from 'react'
import { Download, X } from 'lucide-react'
import { Button } from '@/components/ui/button'

type BIPEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

const DISMISS_KEY = 'kdolcia-install-dismissed'

export function InstallPrompt() {
  const [evt, setEvt] = useState<BIPEvent | null>(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    if (typeof window === 'undefined') return
    if (localStorage.getItem(DISMISS_KEY) === '1') return
    // Already installed?
    if (window.matchMedia('(display-mode: standalone)').matches) return

    function handler(e: Event) {
      e.preventDefault()
      setEvt(e as BIPEvent)
      setVisible(true)
    }
    window.addEventListener('beforeinstallprompt', handler)
    return () => window.removeEventListener('beforeinstallprompt', handler)
  }, [])

  async function handleInstall() {
    if (!evt) return
    await evt.prompt()
    const choice = await evt.userChoice
    if (choice.outcome === 'accepted') setVisible(false)
    setEvt(null)
  }

  function dismiss() {
    localStorage.setItem(DISMISS_KEY, '1')
    setVisible(false)
  }

  if (!visible) return null

  return (
    <div className="fixed bottom-24 left-4 right-4 z-40 md:bottom-6 md:left-auto md:right-6 md:max-w-sm">
      <div className="rounded-xl border border-cream-300 bg-white shadow-lg p-4 flex items-start gap-3">
        <div className="h-10 w-10 rounded-lg bg-berry-600 flex items-center justify-center shrink-0">
          <span className="text-white font-serif font-bold text-lg">K.</span>
        </div>

        <div className="flex-1 min-w-0">
          <p className="font-semibold text-ink-900 text-sm">
            Installer K&apos;Dolcia
          </p>
          <p className="text-xs text-ink-500 mt-1">
            Accès rapide depuis votre écran d&apos;accueil
          </p>
          <div className="flex gap-2 mt-3">
            <Button size="sm" onClick={handleInstall}>
              <Download className="h-3.5 w-3.5" />
              Installer
            </Button>
            <Button size="sm" variant="ghost" onClick={dismiss}>
              Plus tard
            </Button>
          </div>
        </div>

        <button
          onClick={dismiss}
          className="text-ink-400 hover:text-ink-700 -mt-1 -mr-1"
          aria-label="Fermer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}