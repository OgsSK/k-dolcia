import { ReviewCard, type ReviewItem } from './review-card'
import { RatingSummary } from './rating-summary'

interface ReviewsListProps {
  reviews: ReviewItem[]
  average: number
  total: number
  distribution?: { [key: number]: number }
  title?: string
}

export function ReviewsList({
  reviews,
  average,
  total,
  distribution,
  title = 'Avis clients',
}: ReviewsListProps) {
  if (total === 0) {
    return (
      <div className="rounded-xl border border-dashed border-cream-300 bg-white p-8 text-center">
        <p className="text-sm text-ink-500">
          Aucun avis pour le moment.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <RatingSummary average={average} total={total} distribution={distribution} />

      <div className="space-y-3">
        {reviews.map((r) => (
          <ReviewCard key={r.id} review={r} />
        ))}
      </div>
    </div>
  )
}