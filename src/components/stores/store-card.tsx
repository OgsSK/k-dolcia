// src/components/stores/store-card.tsx

import Link from 'next/link'
import Image from 'next/image'
import {
  MapPin,
  Star,
  Truck,
  Store as StoreIcon,
  Banknote,
  Smartphone,
  Clock,
} from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { FavoriteButton } from '@/components/products/favorite-button'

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
  // services
  accepts_delivery?: boolean
  accepts_pickup?: boolean
  accepts_cash_on_delivery?: boolean
  accepts_online_payment?: boolean
  min_preparation_minutes?: number | null
  // état d'ouverture
  is_open?: boolean
  is_open_now?: boolean
  // géolocalisation
  latitude?: number | null
  longitude?: number | null
  // ✅ nouveau : livre au quartier du client
  delivers_to_user?: boolean
}

export function StoreCard({ store }: { store: StoreCardData }) {
  const isClosed = store.is_open_now === false || store.is_open === false

  return (
    <div className="relative group">
      <Link href={`/boutiques/${store.slug}`}>
        <Card className="overflow-hidden h-full transition-all duration-200 hover:shadow-md hover:-translate-y-0.5">
          <div className="relative aspect-[2/1] bg-cream-100 overflow-hidden">
            {store.cover_url ? (
              <Image
                src={store.cover_url}
                alt={store.name}
                fill
                // ✅ Contourne le bug Next 16 + Turbopack : remotePatterns n'est
                //    pas propagé au bundle client, donc on désactive l'optim
                //    pour cette image (les URLs Unsplash/Supabase sont déjà optimisées).
                unoptimized
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                className="object-cover group-hover:scale-[1.03] transition-transform duration-300"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-5xl">
                🏪
              </div>
            )}
            {isClosed && (
              <div className="absolute top-2 left-2">
                <Badge variant="danger" className="text-[10px]">
                  Fermée
                </Badge>
              </div>
            )}
          </div>

          <div className="p-4 flex items-start gap-3">
            <div className="relative w-12 h-12 rounded-full bg-berry-100 shrink-0 overflow-hidden border-2 border-white -mt-6 shadow-sm">
              {store.logo_url ? (
                <Image
                  src={store.logo_url}
                  alt={store.name}
                  fill
                  // ✅ Même correctif que pour la cover
                  unoptimized
                  sizes="48px"
                  className="object-cover"
                />
              ) : (
                <span className="w-full h-full flex items-center justify-center text-berry-600 font-bold text-lg">
                  {store.name.slice(0, 1).toUpperCase()}
                </span>
              )}
            </div>

            <div className="flex-1 min-w-0">
              <h3 className="font-semibold text-ink-900 truncate">
                {store.name}
              </h3>
              {(store.district || store.city) && (
                <p className="text-xs text-ink-500 flex items-center gap-1 mt-0.5">
                  <MapPin className="h-3 w-3" />
                  {[store.district, store.city].filter(Boolean).join(', ')}
                </p>
              )}
              {store.total_reviews > 0 && (
                <p className="text-xs text-ink-600 flex items-center gap-1 mt-1">
                  <Star className="h-3 w-3 fill-honey-400 text-honey-400" />
                  {store.average_rating.toFixed(1)} ({store.total_reviews}{' '}
                  avis)
                </p>
              )}

              {(store.accepts_pickup ||
                store.accepts_delivery ||
                store.accepts_cash_on_delivery ||
                store.accepts_online_payment ||
                store.min_preparation_minutes != null ||
                store.delivers_to_user) && (
                <div className="flex flex-wrap gap-1 mt-2">
                  {/* ✅ Badge « Livre chez vous » en premier pour visibilité */}
                  {store.delivers_to_user && (
                    <Badge
                      variant="success"
                      className="text-[10px] gap-1 py-0.5 px-1.5"
                    >
                      <MapPin className="h-2.5 w-2.5" /> Livre chez vous
                    </Badge>
                  )}
                  {store.accepts_pickup && (
                    <Badge
                      variant="default"
                      className="text-[10px] gap-1 py-0.5 px-1.5"
                    >
                      <StoreIcon className="h-2.5 w-2.5" /> Retrait
                    </Badge>
                  )}
                  {store.accepts_delivery && (
                    <Badge
                      variant="default"
                      className="text-[10px] gap-1 py-0.5 px-1.5"
                    >
                      <Truck className="h-2.5 w-2.5" /> Livraison
                    </Badge>
                  )}
                  {store.accepts_cash_on_delivery && (
                    <Badge
                      variant="success"
                      className="text-[10px] gap-1 py-0.5 px-1.5"
                    >
                      <Banknote className="h-2.5 w-2.5" /> Espèces
                    </Badge>
                  )}
                  {store.accepts_online_payment && (
                    <Badge
                      variant="info"
                      className="text-[10px] gap-1 py-0.5 px-1.5"
                    >
                      <Smartphone className="h-2.5 w-2.5" /> Mobile
                    </Badge>
                  )}
                  {store.min_preparation_minutes != null &&
                    store.min_preparation_minutes > 0 && (
                      <Badge
                        variant="warning"
                        className="text-[10px] gap-1 py-0.5 px-1.5"
                      >
                        <Clock className="h-2.5 w-2.5" /> ~
                        {store.min_preparation_minutes} min
                      </Badge>
                    )}
                </div>
              )}
            </div>
          </div>
        </Card>
      </Link>

      <FavoriteButton
        storeId={store.id}
        size="sm"
        className="absolute top-2 right-2 z-10 opacity-0 group-hover:opacity-100 transition-opacity"
      />
    </div>
  )
}