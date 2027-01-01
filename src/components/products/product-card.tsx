// src/components/products/product-card.tsx

import Link from 'next/link'
import Image from 'next/image'
import { Star } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { FavoriteButton } from './favorite-button'

export interface ProductCardData {
  id: string
  slug: string | null
  name: string
  base_price: number
  availability: string
  primary_image_url: string | null
  store_name?: string
  store_slug?: string
  average_rating?: number
  total_reviews?: number
}

// ✅ Niveau 1 : seules les 2 valeurs avec un flux réel sont mappées.
//    Les 3 valeurs mortes (on_reservation, scheduled, sold_out) sont retirées.
//    → voir Niveau 2 (on_reservation) et Niveau 3 (scheduled / sold_out).
const availabilityLabels: Record<string, string> = {
  available: 'Disponible',
  unavailable: 'Indisponible',
}

const availabilityVariants: Record<
  string,
  'success' | 'warning' | 'default' | 'danger'
> = {
  available: 'success',
  unavailable: 'default',
}

export function ProductCard({ product }: { product: ProductCardData }) {
  const href = product.slug ? `/produits/${product.slug}` : '#'
  const reviewCount = product.total_reviews ?? 0
  const ratingAvg = Number(product.average_rating ?? 0)

  return (
    <div className="relative group">
      <Link href={href}>
        <Card className="overflow-hidden h-full flex flex-col transition-all duration-200 hover:shadow-md hover:-translate-y-0.5">
          <div className="relative aspect-square bg-cream-100 overflow-hidden">
            {product.primary_image_url ? (
              <Image
                src={product.primary_image_url}
                alt={product.name}
                fill
                // ✅ Contourne le bug Next 16 + Turbopack en dev :
                //    remotePatterns n'est pas propagé au bundle client,
                //    donc on désactive l'optim pour cette image externe.
                unoptimized
                sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                className="object-cover group-hover:scale-[1.03] transition-transform duration-300"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-4xl">
                🍰
              </div>
            )}
          </div>

          <div className="p-3.5 flex-1 flex flex-col gap-1">
            <h3 className="font-medium text-ink-900 line-clamp-2 text-sm">
              {product.name}
            </h3>
            {product.store_name && (
              <p className="text-xs text-ink-500 truncate">
                {product.store_name}
              </p>
            )}

            {reviewCount > 0 && (
              <div className="flex items-center gap-1 text-xs text-ink-600">
                <Star className="h-3 w-3 fill-honey-400 text-honey-400" />
                <span className="font-semibold text-ink-900 tabular-nums">
                  {ratingAvg.toFixed(1)}
                </span>
                <span className="text-ink-400">
                  ({reviewCount} avis)
                </span>
              </div>
            )}

            <div className="mt-auto pt-2.5 flex items-center justify-between gap-2">
              <span className="font-bold text-ink-900 text-sm tabular-nums">
                {product.base_price.toLocaleString('fr-FR')} F
              </span>
              <Badge
                variant={
                  availabilityVariants[product.availability] ?? 'default'
                }
                className="text-[10px] px-1.5 py-0"
              >
                {availabilityLabels[product.availability] ??
                  product.availability}
              </Badge>
            </div>
          </div>
        </Card>
      </Link>

      <FavoriteButton
        productId={product.id}
        size="sm"
        className="absolute top-2 right-2 z-10 opacity-0 group-hover:opacity-100 transition-opacity"
      />
    </div>
  )
}