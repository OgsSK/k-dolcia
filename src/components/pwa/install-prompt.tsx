'use client'

import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { Bell, Download, Loader2, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { createClient } from '@/lib/supabase/client'
import { usePwaState } from '@/hooks/use-pwa-state'
import { captureInstallEvent, enablePush, promptInstall, syncPushSubscription } from '@/lib/pwa-client'
import { IosInstallSteps } from './pwa-setup-card'

const SNOOZE = { push: 'kdolcia-push-snooze', install: 'kdolcia-install-snooze' }
const DAYS = { push: 3, install: 7 }
const HIDDEN_ON = ['/connexion', '/inscription', '/offline', '/mot-de-passe']

captureInstallEvent()

function snoozed(key: string) {
  return Number(localStorage.getItem(key) ?? 0) > Date.now()
}
function snooze(key: string, days: number) {
  localStorage.setItem(key, String(Date.now() + days * 86400000))
}

// Rappel discret : activer les notifications (prioritaire) ou installer l'app.
// « Plus tard » le masque quelques jours ; les deux restent accessibles dans Compte › Notifications.
export function InstallPrompt() {
  const s = usePwaState()
  const pathname = usePathname()
  const [loggedIn, setLoggedIn] = useState(false)
  const [delayDone, setDelayDone] = useState(false)
  const [closed, setClosed] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const t = setTimeout(() => setDelayDone(true), 5000)
    createClient()
      .auth.getSession()
      .then(({ data }) => {
        const ok = Boolean(data.session)
        setLoggedIn(ok)
        if (ok) syncPushSubscription()
      })
    return () => clearTimeout(t)
  }, [])

  if (!s.ready || !delayDone || closed || HIDDEN_ON.some((p) => pathname?.startsWith(p))) return null

  const iosNeedsInstall = s.ios && !s.installed
  const showPush = loggedIn && s.pushSupported && s.permission === 'default' && !snoozed(SNOOZE.push)
  const showInstall =
    !showPush && !s.installed && (s.canInstall || s.ios) && !snoozed(SNOOZE.install)
  if (!showPush && !showInstall) return null

  const later = () => {
    snooze(showPush ? SNOOZE.push : SNOOZE.install, showPush ? DAYS.push : DAYS.install)
    setClosed(true)
  }

  const act = async () => {
    setBusy(true)
    if (showPush) await enablePush()
    else await promptInstall()
    setBusy(false)
    setClosed(true)
  }

  return (
    <div className="fixed bottom-24 left-4 right-4 z-40 md:bottom-6 md:left-auto md:right-6 md:max-w-sm kd-drop-up" data-testid="pwa-nudge">
      <div className="rounded-xl border border-cream-300 bg-white shadow-lg p-4 flex items-start gap-3">
        <div className="h-10 w-10 rounded-lg bg-berry-600 flex items-center justify-center shrink-0 text-white">
          {showPush ? <Bell className="h-5 w-5" /> : <span className="font-serif font-bold text-lg">K.</span>}
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-ink-900 text-sm" data-testid="pwa-nudge-title">
            {showPush ? 'Activer les notifications' : "Installer l'application K'Dolcia"}
          </p>
          <p className="text-xs text-ink-500 mt-1">
            {showPush
              ? 'Soyez prévenu tout de suite : commandes, livraisons, paiements et rappels.'
              : iosNeedsInstall
                ? 'Pour un accès rapide et recevoir les notifications sur iPhone :'
                : 'Accès en un geste depuis votre écran d’accueil, même hors connexion.'}
          </p>
          {showInstall && iosNeedsInstall && <IosInstallSteps />}
          <div className="flex gap-2 mt-3">
            {(showPush || s.canInstall) && (
              <Button size="sm" onClick={act} disabled={busy} data-testid="pwa-nudge-accept">
                {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : showPush ? <Bell className="h-3.5 w-3.5" /> : <Download className="h-3.5 w-3.5" />}
                {showPush ? 'Activer' : 'Installer'}
              </Button>
            )}
            <Button size="sm" variant="ghost" onClick={later} data-testid="pwa-nudge-later">
              Plus tard
            </Button>
          </div>
        </div>
        <button onClick={later} className="text-ink-400 hover:text-ink-700 -mt-1 -mr-1" aria-label="Fermer" data-testid="pwa-nudge-close">
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}
