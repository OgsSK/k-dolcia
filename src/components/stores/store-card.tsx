import Link from 'next/link'
import { MapPin, Star } from 'lucide-react'
import { Card } from '@/components/ui/card'

export interface StoreCardData {
  id: string
  slug: string
  name: string
  logo_url: string | null
  cover_url: string | null
  city: string | null
  district: string | null
  average_rating: number
  total_reviews: number
}

interface StoreCardProps {
  store: StoreCardData
}

export function StoreCard({ store }: StoreCardProps) {
  return (
    <Link href={`/boutiques/${store.slug}`} className="group">
      <Card className="overflow-hidden h-full transition-shadow hover:shadow-md">
        <div className="aspect-[2/1] bg-cream-100 overflow-hidden">
          {store.cover_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={store.cover_url}
              alt={store.name}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              loading="lazy"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-5xl">
              🏪
            </div>
          )}
        </div>

        <div className="p-4 flex items-start gap-3">
          <div className="w-12 h-12 rounded-full bg-chocolate-100 shrink-0 flex items-center justify-center overflow-hidden">
            {store.logo_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={store.logo_url}
                alt={store.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-chocolate-600 font-bold text-lg">
                {store.name.slice(0, 1).toUpperCase()}
              </span>
            )}
          </div>

          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-chocolate-900 truncate">
              {store.name}
            </h3>
            {(store.district || store.city) && (
              <p className="text-xs text-gray-500 flex items-center gap-1 mt-0.5">
                <MapPin className="h-3 w-3" />
                {[store.district, store.city].filter(Boolean).join(', ')}
              </p>
            )}
            {store.total_reviews > 0 && (
              <p className="text-xs text-gray-600 flex items-center gap-1 mt-1">
                <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                {store.average_rating.toFixed(1)} ({store.total_reviews} avis)
              </p>
            )}
          </div>
        </div>
      </Card>
    </Link>
  )
}