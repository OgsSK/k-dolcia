'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import {
  Flag,
  Loader2,
  AlertTriangle,
  CheckCircle2,
  X,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Alert } from '@/components/ui/alert'
import { reportStoreAction } from '@/actions/store-reports'
import {
  STORE_REPORT_CATEGORIES,
  STORE_REPORT_CATEGORY_LABELS,
  type StoreReportCategory,
} from '@/lib/store-reports'

interface Props {
  storeId: string
  storeName: string
  hasOpenReport?: boolean
  disabled?: boolean
  /** Mode compact : icône seule (pour barre d'action / breadcrumb) */
  compact?: boolean
}

export function ReportStoreDialog({
  storeId,
  storeName,
  hasOpenReport = false,
  disabled = false,
  compact = false,
}: Props) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [category, setCategory] = useState<StoreReportCategory | ''>('')
  const [reason, setReason] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [isPending, startTransition] = useTransition()

  // ── Déjà signalé (pending/reviewed) ─────────────────────────────
  if (hasOpenReport) {
    if (compact) {
      return (
        <span
          className="inline-flex items-center justify-center h-9 w-9 rounded-md border border-cream-300 bg-cream-50 text-honey-600"
          title="Signalement en cours d'examen"
          aria-label="Signalement en cours d'examen"
        >
          <Flag className="h-4 w-4" />
        </span>
      )
    }
    return (
      <span className="inline-flex items-center gap-1.5 text-xs text-ink-500">
        <Flag className="h-3.5 w-3.5 text-honey-600" />
        Signalement en cours d&apos;examen
      </span>
    )
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    if (!category) {
      setError('Choisissez un motif')
      return
    }
    if (reason.trim().length < 10) {
      setError('Décrivez le problème (10 caractères minimum)')
      return
    }

    startTransition(async () => {
      const res = await reportStoreAction({
        store_id: storeId,
        category,
        reason: reason.trim(),
      })
      if (res && 'error' in res) {
        setError(res.error)
        return
      }
      if (compact) {
        // Mode compact : on ferme, le flag repassera en état "en cours"
        // dès que le parent aura rafraîchi (hasOpenReport=true)
        setOpen(false)
      } else {
        setSuccess(true)
      }
      router.refresh()
    })
  }

  // ── État fermé (bouton) ────────────────────────────────────────
  if (!open) {
    if (compact) {
      return (
        <button
          type="button"
          onClick={() => setOpen(true)}
          disabled={disabled}
          className="inline-flex items-center justify-center h-9 w-9 rounded-md border border-cream-300 bg-white text-ink-500 hover:border-danger-300 hover:text-danger-700 hover:bg-danger-50 transition-colors disabled:opacity-40"
          title="Signaler cette boutique"
          aria-label="Signaler cette boutique"
        >
          <Flag className="h-4 w-4" />
        </button>
      )
    }
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        disabled={disabled}
        className="inline-flex items-center gap-1.5 text-xs text-ink-500 hover:text-danger-700 transition-colors disabled:opacity-40"
      >
        <Flag className="h-3.5 w-3.5" />
        Signaler cette boutique
      </button>
    )
  }

  // ── État succès (mode inline uniquement) ──────────────────────
  if (success && !compact) {
    return (
      <div className="rounded-xl border border-success-200 bg-success-50 p-4 flex items-start gap-3 text-sm">
        <CheckCircle2 className="h-5 w-5 text-success-600 shrink-0 mt-0.5" />
        <div className="flex-1">
          <p className="font-semibold text-success-800">
            Signalement envoyé
          </p>
          <p className="text-success-700 mt-0.5">
            Notre équipe va examiner votre signalement et prendra les mesures
            nécessaires. Vous ne pouvez pas signaler cette boutique à nouveau
            tant que celui-ci est en cours de traitement.
          </p>
        </div>
      </div>
    )
  }

  // ── Modale ─────────────────────────────────────────────────────
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl bg-white shadow-xl border border-cream-300">
        {/* Header */}
        <div className="flex items-start justify-between p-5 border-b border-cream-300">
          <div className="flex items-start gap-3">
            <div className="h-9 w-9 rounded-lg bg-danger-50 text-danger-700 flex items-center justify-center shrink-0">
              <Flag className="h-4 w-4" />
            </div>
            <div>
              <p className="font-serif text-lg font-semibold text-ink-900">
                Signaler cette boutique
              </p>
              <p className="text-sm text-ink-500 mt-0.5">{storeName}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="text-ink-400 hover:text-ink-700 transition-colors"
            aria-label="Fermer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && <Alert variant="danger">{error}</Alert>}

          <div className="space-y-1.5">
            <Label htmlFor="report-category" className="text-sm">
              Motif *
            </Label>
            <select
              id="report-category"
              value={category}
              onChange={(e) =>
                setCategory(e.target.value as StoreReportCategory | '')
              }
              required
              className="h-10 w-full rounded-md border border-cream-300 bg-white px-3 text-sm text-ink-900 focus:outline-none focus:ring-2 focus:ring-berry-500"
            >
              <option value="">— Choisir —</option>
              {STORE_REPORT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {STORE_REPORT_CATEGORY_LABELS[cat]}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="report-reason" className="text-sm">
              Description * ({reason.length}/2000)
            </Label>
            <Textarea
              id="report-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={5}
              maxLength={2000}
              required
              placeholder="Décrivez précisément ce qui vous pose problème (produit, comportement, contenu...)."
            />
          </div>

          <div className="rounded-lg bg-cream-50 border border-cream-200 p-3 text-xs text-ink-600 flex items-start gap-2">
            <AlertTriangle className="h-3.5 w-3.5 text-warning-600 shrink-0 mt-0.5" />
            <span>
              Ce signalement est confidentiel. La boutique ne verra pas votre
              identité. Vous ne pouvez signaler cette boutique qu&apos;une
              seule fois tant que le signalement est en cours.
            </span>
          </div>

          <div className="flex items-center gap-2 justify-end pt-1">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setOpen(false)}
              disabled={isPending}
            >
              Annuler
            </Button>
            <Button
              type="submit"
              size="sm"
              variant="danger"
              disabled={isPending}
            >
              {isPending ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Envoi...
                </>
              ) : (
                <>
                  <Flag className="h-3.5 w-3.5" />
                  Envoyer le signalement
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}