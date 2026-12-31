'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Flag, MessageSquare, Loader2 } from 'lucide-react'
import { StarRating } from './star-rating'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Alert } from '@/components/ui/alert'
import { formatRelativeTime } from '@/lib/utils'
import { reportReviewAction } from '@/actions/reviews'

export interface ReviewItem {
  id: string
  rating: number
  comment: string | null
  aspects: { taste?: number; quality?: number; speed?: number } | null
  seller_reply: string | null
  seller_replied_at: string | null
  created_at: string
  client: { first_name: string | null; last_name: string | null } | null
  product?: { name: string; slug: string } | null
}

interface ReviewCardProps {
  review: ReviewItem
}

export function ReviewCard({ review }: ReviewCardProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [reporting, setReporting] = useState(false)
  const [reason, setReason] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [reported, setReported] = useState(false)

  const author = [review.client?.first_name, review.client?.last_name]
    .filter(Boolean)
    .join(' ') || 'Client'

  function handleReport() {
    if (!reason.trim()) return
    startTransition(async () => {
      const res = await reportReviewAction(review.id, reason)
      if (res && 'error' in res) setError(res.error)
      else {
        setReported(true)
        setReporting(false)
      }
    })
  }

  return (
    <div className="rounded-xl border border-cream-300 bg-white p-4">
      <div className="flex items-start justify-between gap-3 mb-2">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <StarRating value={review.rating} size="sm" readOnly />
            <span className="text-xs text-ink-400">
              {formatRelativeTime(review.created_at)}
            </span>
          </div>
          <p className="text-sm font-medium text-ink-900">{author}</p>
          {review.product && (
            <p className="text-xs text-ink-500">
              sur <span className="text-berry-600">{review.product.name}</span>
            </p>
          )}
        </div>

        {!reported && (
          <button
            type="button"
            onClick={() => setReporting((v) => !v)}
            className="text-xs text-ink-400 hover:text-danger-600 inline-flex items-center gap-1"
            aria-label="Signaler"
          >
            <Flag className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {review.comment && (
        <p className="text-sm text-ink-700 whitespace-pre-line mt-2">
          {review.comment}
        </p>
      )}

      {review.aspects && (
        <div className="mt-3 flex flex-wrap gap-2 text-xs">
          {review.aspects.taste && (
            <span className="px-2 py-1 rounded bg-cream-100 text-ink-600">
              Goût : {review.aspects.taste}/5
            </span>
          )}
          {review.aspects.quality && (
            <span className="px-2 py-1 rounded bg-cream-100 text-ink-600">
              Qualité : {review.aspects.quality}/5
            </span>
          )}
          {review.aspects.speed && (
            <span className="px-2 py-1 rounded bg-cream-100 text-ink-600">
              Délai : {review.aspects.speed}/5
            </span>
          )}
        </div>
      )}

      {review.seller_reply && (
        <div className="mt-3 rounded-lg bg-cream-100 p-3">
          <p className="text-xs font-semibold text-ink-700 mb-1 flex items-center gap-1">
            <MessageSquare className="h-3 w-3" />
            Réponse du vendeur
          </p>
          <p className="text-sm text-ink-700 whitespace-pre-line">
            {review.seller_reply}
          </p>
        </div>
      )}

      {reporting && (
        <div className="mt-3 space-y-2">
          {error && <Alert variant="danger">{error}</Alert>}
          <Textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Motif du signalement..."
            rows={2}
          />
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="danger"
              onClick={handleReport}
              disabled={isPending || !reason.trim()}
            >
              {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Signaler'}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setReporting(false)}>
              Annuler
            </Button>
          </div>
        </div>
      )}

      {reported && (
        <p className="mt-2 text-xs text-success-600">
          Merci, le signalement a été transmis à la modération.
        </p>
      )}
    </div>
  )
}