'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Copy, RefreshCw, KeyRound, Check, Loader2 } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Alert } from '@/components/ui/alert'
import { regenerateDeliveryOtpAction } from '@/actions/delivery-otp'

interface Props {
  orderId: string
  otp: string | null
  isPickup: boolean
  canRegenerate: boolean
}

export function DeliveryOtpCard({
  orderId,
  otp,
  isPickup,
  canRegenerate,
}: Props) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function copy() {
    if (!otp) return
    try {
      await navigator.clipboard.writeText(otp)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // clipboard indisponible
    }
  }

  function regenerate() {
    setError(null)
    startTransition(async () => {
      const res = await regenerateDeliveryOtpAction({ orderId })
      if (res && 'error' in res) setError(res.error)
      else router.refresh()
    })
  }

  return (
    <Card className="border-berry-300 ring-1 ring-berry-100">
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <KeyRound className="h-4 w-4 text-berry-600" />
          Code de {isPickup ? 'retrait' : 'livraison'}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-sm text-ink-600">
          {isPickup
            ? 'Présentez ce code à la boutique pour récupérer votre commande.'
            : 'Communiquez ce code au livreur uniquement quand il vous remet votre commande.'}
        </p>

        {otp ? (
          <div className="rounded-xl bg-berry-50 border border-berry-200 p-4 flex items-center justify-between gap-3">
            <div className="flex items-baseline gap-1 font-mono text-3xl font-bold text-berry-700 tracking-widest">
              {otp.slice(0, 3)}
              <span className="text-berry-300">·</span>
              {otp.slice(3)}
            </div>
            <Button size="sm" variant="outline" onClick={copy}>
              {copied ? (
                <>
                  <Check className="h-4 w-4 text-success-600" />
                  Copié
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  Copier
                </>
              )}
            </Button>
          </div>
        ) : (
          <div className="rounded-xl bg-cream-50 border border-cream-300 p-4 text-sm text-ink-600">
            Aucun code généré pour l’instant. Clique sur « Générer un code »
            ci-dessous.
          </div>
        )}

        {error && <Alert variant="danger">{error}</Alert>}

        {canRegenerate && (
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs text-ink-400">
              {otp
                ? "Code perdu ou compromis ? Régénérez-en un nouveau — l'ancien sera invalidé."
                : 'Génère ton code de remise pour cette commande.'}
            </p>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={regenerate}
              disabled={isPending}
            >
              {isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" />
              )}
              {otp ? 'Nouveau code' : 'Générer un code'}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  )
}