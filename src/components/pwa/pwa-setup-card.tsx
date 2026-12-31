'use client'

import { useState } from 'react'
import { Bell, BellOff, Check, Download, Loader2, Share, SquarePlus, Smartphone } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { usePwaState } from '@/hooks/use-pwa-state'
import { disablePush, enablePush, promptInstall } from '@/lib/pwa-client'

export function IosInstallSteps() {
  return (
    <ol className="mt-2 space-y-1.5 text-xs text-ink-600" data-testid="ios-install-steps">
      <li className="flex items-center gap-1.5">
        1. Touchez <Share className="h-3.5 w-3.5" /> <strong>Partager</strong> en bas de Safari
      </li>
      <li className="flex items-center gap-1.5">
        2. Choisissez <SquarePlus className="h-3.5 w-3.5" /> <strong>Sur l&apos;écran d&apos;accueil</strong>
      </li>
      <li>3. Ouvrez K&apos;Dolcia depuis l&apos;icône, puis activez les notifications</li>
    </ol>
  )
}

function Line({ icon, title, text, action }: { icon: React.ReactNode; title: string; text: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 py-3">
      <div className="flex items-start gap-3 min-w-0">
        <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-berry-50 text-berry-700">{icon}</div>
        <div className="min-w-0">
          <p className="text-sm font-medium text-ink-900">{title}</p>
          <div className="text-xs text-ink-500 mt-0.5">{text}</div>
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  )
}

// Carte « Application & notifications » : toujours accessible pour installer ou activer plus tard
export function PwaSetupCard({
  audience = 'client',
  hideWhenDone = false,
}: {
  audience?: 'client' | 'seller' | 'driver'
  hideWhenDone?: boolean
}) {
  const s = usePwaState()
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)

  if (!s.ready) return null
  if (hideWhenDone && s.subscribed && (s.installed || (!s.canInstall && !s.ios))) return null

  const why =
    audience === 'seller'
      ? 'Nouvelles commandes, paiements reçus et rappels de commission en direct.'
      : audience === 'driver'
        ? 'Soyez prévenu dès qu’une livraison vous est confiée.'
        : 'Suivi de vos commandes en temps réel, même app fermée.'

  const toggle = async () => {
    setBusy(true)
    setMsg(null)
    if (s.subscribed) await disablePush()
    else {
      const r = await enablePush()
      if (r === 'denied') setMsg('Autorisation refusée : réactivez-la dans les réglages du navigateur (icône cadenas › Notifications).')
      if (r === 'error') setMsg('Activation impossible pour le moment, réessayez.')
    }
    setBusy(false)
  }

  const iosNeedsInstall = s.ios && !s.installed

  return (
    <section className="rounded-xl border border-cream-300 bg-white px-4 divide-y divide-cream-200" data-testid="pwa-setup-card">
      <Line
        icon={<Smartphone className="h-4 w-4" />}
        title="Application K'Dolcia"
        text={
          s.installed
            ? 'Installée sur cet appareil'
            : s.ios
              ? <IosInstallSteps />
              : s.canInstall
                ? 'Accès en un geste depuis votre écran d’accueil'
                : 'Ouvrez le menu du navigateur (⋮) puis « Installer l’application » ou « Ajouter à l’écran d’accueil ».'
        }
        action={
          s.installed ? (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-success-700"><Check className="h-3.5 w-3.5" /> Installée</span>
          ) : s.canInstall ? (
            <Button size="sm" onClick={() => promptInstall()} data-testid="pwa-install-button">
              <Download className="h-3.5 w-3.5" /> Installer
            </Button>
          ) : null
        }
      />
      <Line
        icon={s.subscribed ? <Bell className="h-4 w-4" /> : <BellOff className="h-4 w-4" />}
        title="Notifications push"
        text={
          <>
            {!s.pushSupported && !iosNeedsInstall
              ? 'Non disponibles sur ce navigateur. Essayez Chrome ou l’app installée.'
              : iosNeedsInstall
                ? 'Sur iPhone, installez d’abord l’application (ci-dessus).'
                : s.permission === 'denied'
                  ? 'Bloquées : autorisez-les dans les réglages du navigateur.'
                  : s.subscribed
                    ? 'Activées sur cet appareil.'
                    : why}
            {msg && <p className="mt-1 text-danger-600" data-testid="pwa-push-msg">{msg}</p>}
          </>
        }
        action={
          s.pushSupported && s.permission !== 'denied' ? (
            <Button size="sm" variant={s.subscribed ? 'outline' : 'primary'} onClick={toggle} disabled={busy} data-testid="pwa-push-toggle">
              {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : s.subscribed ? 'Désactiver' : 'Activer'}
            </Button>
          ) : null
        }
      />
    </section>
  )
}
