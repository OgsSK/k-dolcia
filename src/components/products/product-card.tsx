import Link from 'next/link'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'

export interface ProductCardData {
  id: string
  slug: string | null
  name: string
  base_price: number
  availability: string
  primary_image_url: string | null
  store_name?: string
  store_slug?: string
}

interface ProductCardProps {
  product: ProductCardData
}

const availabilityLabels: Record<string, string> = {
  available: 'Disponible',
  on_reservation: 'Sur réservation',
  scheduled: 'Programmé',
  unavailable: 'Indisponible',
  sold_out: 'Épuisé',
}

const availabilityVariants: Record<string, 'success' | 'warning' | 'default' | 'danger'> = {
  available: 'success',
  on_reservation: 'warning',
  scheduled: 'warning',
  unavailable: 'default',
  sold_out: 'danger',
}

export function ProductCard({ product }: ProductCardProps) {
  const href = product.slug ? `/produits/${product.slug}` : '#'

  return (
    <Link href={href} className="group">
      <Card className="overflow-hidden h-full flex flex-col transition-shadow hover:shadow-md">
        <div className="aspect-square bg-cream-100 overflow-hidden">
          {product.primary_image_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={product.primary_image_url}
              alt={product.name}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              loading="lazy"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-4xl">
              🍰
            </div>
          )}
        </div>

        <div className="p-3 flex-1 flex flex-col gap-1">
          <h3 className="font-medium text-chocolate-900 line-clamp-2 text-sm">
            {product.name}
          </h3>
          {product.store_name && (
            <p className="text-xs text-gray-500 truncate">{product.store_name}</p>
          )}
          <div className="mt-auto pt-2 flex items-center justify-between gap-2">
            <span className="font-bold text-chocolate-700 text-sm">
              {product.base_price.toLocaleString('fr-FR')} FCFA
            </span>
            <Badge
              variant={availabilityVariants[product.availability] ?? 'default'}
              className="text-[10px] px-1.5"
            >
              {availabilityLabels[product.availability] ?? product.availability}
            </Badge>
          </div>
        </div>
      </Card>
    </Link>
  )
}