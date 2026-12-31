'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import {
  Loader2,
  Send,
  Pencil,
  Trash2,
  Store as StoreIcon,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Alert } from '@/components/ui/alert'
import { replyReviewAction, deleteReplyAction } from '@/actions/reviews'

interface Props {
  reviewId: string
  initialReply: string | null
  initialRepliedAt: string | null
}

export function ReviewReplyForm({
  reviewId,
  initialReply,
  initialRepliedAt,
}: Props) {
  const router = useRouter()
  const [reply, setReply] = useState(initialReply ?? '')
  const [editing, setEditing] = useState(!initialReply)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    if (!reply.trim()) {
      setError('Réponse vide')
      return
    }
    startTransition(async () => {
      const res = await replyReviewAction(reviewId, reply.trim())
      if (res && 'error' in res) {
        setError(res.error)
        return
      }
      setEditing(false)
      router.refresh()
    })
  }

  function handleDelete() {
    setError(null)
    startTransition(async () => {
      const res = await deleteReplyAction(reviewId)
      if (res && 'error' in res) {
        setError(res.error)
        return
      }
      setReply('')
      setEditing(true)
      setConfirmDelete(false)
      router.refresh()
    })
  }

  // === Mode lecture : réponse publiée ===
  if (!editing && initialReply) {
    return (
      <div className="rounded-xl bg-cream-50 border border-cream-200 p-4">
        {error && (
          <Alert variant="danger" className="mb-2">
            {error}
          </Alert>
        )}
        <div className="flex items-center gap-2 mb-1.5">
          <StoreIcon className="h-3.5 w-3.5 text-berry-600" />
          <span className="text-xs font-semibold text-ink-900">
            Votre réponse
          </span>
          {initialRepliedAt && (
            <span className="text-[11px] text-ink-400">
              ·{' '}
              {new Date(initialRepliedAt).toLocaleDateString('fr-FR', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
              })}
            </span>
          )}
        </div>
        <p className="text-sm text-ink-700 leading-relaxed whitespace-pre-line">
          {initialReply}
        </p>

        <div className="mt-3 flex items-center gap-2 flex-wrap">
          {!confirmDelete ? (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setEditing(true)}
                disabled={isPending}
              >
                <Pencil className="h-3.5 w-3.5" />
                Modifier
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setConfirmDelete(true)}
                disabled={isPending}
                className="text-danger-600 hover:bg-danger-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Supprimer
              </Button>
            </>
          ) : (
            <>
              <span className="text-xs text-ink-600">
                Supprimer la réponse ?
              </span>
              <Button
                type="button"
                variant="danger"
                size="sm"
                onClick={handleDelete}
                disabled={isPending}
              >
                {isPending ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Suppression...
                  </>
                ) : (
                  'Confirmer'
                )}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setConfirmDelete(false)}
                disabled={isPending}
              >
                Annuler
              </Button>
            </>
          )}
        </div>
      </div>
    )
  }

  // === Mode formulaire (création ou édition) ===
  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-xl bg-cream-50 border border-cream-200 p-4 space-y-3"
    >
      {error && <Alert variant="danger">{error}</Alert>}
      <div className="flex items-center gap-2">
        <StoreIcon className="h-3.5 w-3.5 text-berry-600" />
        <span className="text-xs font-semibold text-ink-900">
          {initialReply ? 'Modifier votre réponse' : 'Répondre à cet avis'}
        </span>
      </div>
      <Textarea
        value={reply}
        onChange={(e) => setReply(e.target.value)}
        rows={3}
        maxLength={1000}
        placeholder="Répondez au client (remerciement, précision, geste commercial...)"
      />
      <div className="flex items-center gap-2">
        <Button type="submit" size="sm" disabled={isPending}>
          {isPending ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Envoi...
            </>
          ) : (
            <>
              <Send className="h-3.5 w-3.5" />
              Publier
            </>
          )}
        </Button>
        {initialReply && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setEditing(false)}
            disabled={isPending}
          >
            Annuler
          </Button>
        )}
      </div>
    </form>
  )
}