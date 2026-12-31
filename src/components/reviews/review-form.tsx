'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2, Send, ShieldCheck, User as UserIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Alert } from '@/components/ui/alert'
import { StarRating } from './star-rating'
import { createReviewAction, updateReviewAction } from '@/actions/reviews'

interface ReviewFormProps {
  orderId: string
  storeId: string
  productId?: string | null
  productName?: string

  // Mode édition (tous optionnels)
  reviewId?: string
  initialRating?: number
  initialComment?: string
  initialIsAnonymous?: boolean
  initialAspects?: { taste?: number; quality?: number; speed?: number } | null
  onSuccess?: () => void
}

export function ReviewForm({
  orderId,
  storeId,
  productId,
  productName,
  reviewId,
  initialRating = 0,
  initialComment = '',
  initialIsAnonymous = false,
  initialAspects = null,
  onSuccess,
}: ReviewFormProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [rating, setRating] = useState(initialRating)
  const [comment, setComment] = useState(initialComment)
  const [taste, setTaste] = useState(initialAspects?.taste ?? 0)
  const [quality, setQuality] = useState(initialAspects?.quality ?? 0)
  const [speed, setSpeed] = useState(initialAspects?.speed ?? 0)
  const [isAnonymous, setIsAnonymous] = useState(initialIsAnonymous)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const isEdit = Boolean(reviewId)

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    if (rating < 1) {
      setError('Attribuez une note globale')
      return
    }

    startTransition(async () => {
      const payload = {
        rating,
        comment,
        aspects: {
          taste: taste || undefined,
          quality: quality || undefined,
          speed: speed || undefined,
        },
        is_anonymous: isAnonymous,
      }

      const res = isEdit
        ? await updateReviewAction({ reviewId: reviewId!, ...payload })
        : await createReviewAction({
            order_id: orderId,
            store_id: storeId,
            product_id: productId ?? null,
            ...payload,
          })

      if (res && 'error' in res) {
        setError(res.error)
        return
      }
      setSuccess(true)
      if (onSuccess) onSuccess()
      if (!isEdit) {
        router.push(`/compte/commandes/${orderId}`)
        router.refresh()
      } else {
        router.refresh()
      }
    })
  }

  // En création uniquement, on affiche l'alerte de succès si pas de callback
  if (success && !onSuccess && !isEdit) {
    return <Alert variant="success">Merci pour votre avis !</Alert>
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && <Alert variant="danger">{error}</Alert>}

      {isEdit && (
        <p className="text-sm text-ink-500">
          Vous pouvez modifier votre avis pendant 7 jours après sa publication.
        </p>
      )}

      {productName && !isEdit && (
        <p className="text-sm text-ink-500">
          Avis sur <strong className="text-ink-900">{productName}</strong>
        </p>
      )}

      <div className="space-y-2">
        <Label>Note globale *</Label>
        <StarRating value={rating} onChange={setRating} size="lg" />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label className="text-xs uppercase tracking-wider text-ink-400">Goût</Label>
          <StarRating value={taste} onChange={setTaste} size="sm" />
        </div>
        <div className="space-y-2">
          <Label className="text-xs uppercase tracking-wider text-ink-400">Qualité</Label>
          <StarRating value={quality} onChange={setQuality} size="sm" />
        </div>
        <div className="space-y-2">
          <Label className="text-xs uppercase tracking-wider text-ink-400">Délai</Label>
          <StarRating value={speed} onChange={setSpeed} size="sm" />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="comment">Votre commentaire</Label>
        <Textarea
          id="comment"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Partagez votre expérience..."
          rows={4}
          maxLength={1000}
        />
      </div>

      {/* Choix : nom affiché ou anonyme */}
      <div className="rounded-xl border border-cream-300 bg-cream-50 p-3">
        <label className="flex items-start gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={isAnonymous}
            onChange={(e) => setIsAnonymous(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-cream-400 text-berry-600 focus:ring-berry-500"
          />
          <span className="flex-1 text-sm">
            <span className="flex items-center gap-1.5 font-medium text-ink-900">
              {isAnonymous ? (
                <>
                  <UserIcon className="h-3.5 w-3.5 text-ink-500" />
                  Publier anonymement
                </>
              ) : (
                <>
                  <ShieldCheck className="h-3.5 w-3.5 text-success-600" />
                  Afficher mon prénom (ex. Awa T.)
                </>
              )}
            </span>
            <span className="block text-xs text-ink-500 mt-1">
              {isAnonymous
                ? 'Votre avis apparaîtra sous « Client anonyme ».'
                : 'Votre nom complet reste privé : seul le prénom + initiale du nom sont visibles.'}
            </span>
          </span>
        </label>
      </div>

      <Button type="submit" disabled={isPending || rating < 1}>
        {isPending ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" /> Envoi...
          </>
        ) : isEdit ? (
          'Enregistrer les modifications'
        ) : (
          <>
            <Send className="h-4 w-4" /> Publier mon avis
          </>
        )}
      </Button>
    </form>
  )
}