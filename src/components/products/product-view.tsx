// src/components/products/product-view.tsx

'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import {
  Store as StoreIcon,
  MapPin,
  Clock,
  AlertCircle,
  Star,
  Images,
  Lock,
  Zap,
} from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { ProductGallery } from './product-gallery'
import { ProductPurchasePanel } from './product-purchase-panel'
import type { ProductOptionGroup } from './product-options-selector'

interface Props {
  product: {
    id: string
    slug: string
    name: string
    description: string | null
    base_price: number
    availability: string
    preparation_minutes: number | null
    ingredients: string | null
    allergens: string | null
  }
  store: {
    id: string
    name: string
    slug: string
    logo_url: string | null
    city: string | null
    district: string | null
    is_open: boolean
    is_active: boolean
    next_open_at?: string | null
    closed_reason?: string | null
    open_detail?: string | null
  } | null
  images: { url: string; is_primary: boolean; display_order: number }[]
  optionGroups: ProductOptionGroup[]
  isOwner: boolean
  reviewsAverage: number
  globalTotal: number
  /** Promo automatique active — calculée côté serveur par la page produit. */
  promo?: {
    final_price: number
    discount_label: string
    type: string
    value: number
    max_discount_amount?: number | null
  } | null
}

function formatNextOpen(iso: string | null | undefined): string | null {
  if (!iso) return null
  try {
    return new Date(iso).toLocaleString('fr-FR', {
      weekday: 'long',
      hour: '2-digit',
      minute: '2-digit',
    })
  } catch {
    return null
  }
}

export function ProductView({
  product,
  store,
  images,
  optionGroups,
  isOwner,
  reviewsAverage,
  globalTotal,
  promo,
}: Props) {
  const [variantImages, setVariantImages] = useState<string[]>([])
  const [showProductPhotos, setShowProductPhotos] = useState(false)

  const variantKey = variantImages.join('|')
  useEffect(() => {
    setShowProductPhotos(false)
  }, [variantKey])

  const showingVariants = variantImages.length > 0 && !showProductPhotos

  const displayImages = useMemo(() => {
    if (showingVariants) {
      return variantImages.map((url, i) => ({
        url,
        is_primary: i === 0,
        display_order: i,
      }))
    }
    return images
  }, [images, variantImages, showingVariants])

  const storeIsOpen = store?.is_open ?? true
  const nextOpenLabel = formatNextOpen(store?.next_open_at)

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <div className="space-y-3">
        <ProductGallery
          key={showingVariants ? `variant-${variantKey}` : 'product'}
          images={displayImages}
          productName={product.name}
        />

        {variantImages.length > 0 && (
          <div className="rounded-lg border border-berry-200 bg-berry-50 px-3 py-2 text-xs flex items-center justify-between gap-3 flex-wrap">
            <span className="text-berry-800 flex items-center gap-1.5">
              <Images className="h-3.5 w-3.5" />
              {showingVariants
                ? `Photo${variantImages.length > 1 ? 's' : ''} de la variante sélectionnée`
                : 'Photos du produit'}
            </span>
            <button
              type="button"
              onClick={() => setShowProductPhotos((v) => !v)}
              className="text-berry-700 font-medium hover:underline"
            >
              {showingVariants
                ? 'Voir les photos du produit'
                : 'Revenir à la variante'}
            </button>
          </div>
        )}
      </div>

      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-ink-900">{product.name}</h1>

          <div className="flex items-center gap-3 mt-3 flex-wrap">
            {promo ? (
              <div className="flex items-baseline gap-2 flex-wrap">
                <p className="text-3xl font-bold text-berry-700 tabular-nums">
                  {promo.final_price.toLocaleString('fr-FR')} FCFA
                </p>
                <p className="text-base text-ink-400 line-through tabular-nums">
                  {Number(product.base_price).toLocaleString('fr-FR')} FCFA
                </p>
                <span className="inline-flex items-center gap-1 rounded-full bg-honey-100 text-honey-800 px-2.5 py-0.5 text-xs font-semibold">
                  <Zap className="h-3 w-3" />
                  {promo.discount_label}
                </span>
              </div>
            ) : (
              <p className="text-3xl font-bold text-berry-700 tabular-nums">
                {Number(product.base_price).toLocaleString('fr-FR')} FCFA
              </p>
            )}

            {globalTotal > 0 && (
              <span className="inline-flex items-center gap-1 text-sm text-ink-600">
                <Star className="h-4 w-4 fill-honey-400 text-honey-400" />
                <strong className="text-ink-900">
                  {reviewsAverage.toFixed(1)}
                </strong>
                <span className="text-ink-400">({globalTotal} avis)</span>
              </span>
            )}
          </div>
        </div>

        {store && (
          <Link
            href={`/boutiques/${store.slug}`}
            className="flex items-center gap-3 p-3 rounded-lg border border-cream-300 hover:border-berry-300 hover:bg-cream-50 transition-colors"
          >
            <div className="relative w-10 h-10 rounded-full bg-berry-100 overflow-hidden shrink-0 flex items-center justify-center">
              {store.logo_url ? (
                <Image
                  src={store.logo_url}
                  alt={store.name}
                  fill
                  sizes="40px"
                  className="object-cover"
                />
              ) : (
                <StoreIcon className="h-5 w-5 text-berry-600" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-medium text-ink-900 truncate">{store.name}</p>
              {(store.district || store.city) && (
                <p className="text-xs text-ink-500 flex items-center gap-1">
                  <MapPin className="h-3 w-3" />
                  {[store.district, store.city].filter(Boolean).join(', ')}
                </p>
              )}
            </div>
          </Link>
        )}

        {store && !storeIsOpen && (
          <div className="rounded-lg border border-warning-300 bg-warning-50 p-3 flex items-start gap-2 text-sm">
            <Lock className="h-4 w-4 text-warning-700 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-semibold text-warning-800">
                Boutique actuellement fermée
              </p>
              <p className="text-xs text-warning-700">
                {store.closed_reason ||
                  store.open_detail ||
                  (nextOpenLabel
                    ? `Réouverture ${nextOpenLabel}.`
                    : 'Revenez à ses horaires d’ouverture pour commander.')}
              </p>
            </div>
          </div>
        )}

        {product.description && (
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wide text-berry-700 mb-2">
              Description
            </h2>
            <p className="text-ink-700 whitespace-pre-line">
              {product.description}
            </p>
          </div>
        )}

        {product.preparation_minutes && (
          <div className="flex items-center gap-2 text-sm text-ink-500">
            <Clock className="h-4 w-4 text-berry-500" />
            Préparation : {product.preparation_minutes} min
          </div>
        )}

        <ProductPurchasePanel
          productId={product.id}
          productSlug={product.slug}
          basePrice={Number(product.base_price) || 0}
          availability={product.availability}
          groups={optionGroups}
          isOwner={isOwner}
          storeIsOpen={storeIsOpen}
          storeIsActive={store?.is_active ?? true}
          storeSlug={store?.slug}
          promo={
            promo
              ? { ...promo, label: promo.discount_label }
              : null
          }
          onOptionImagesChange={setVariantImages}
        />

        {(product.ingredients || product.allergens) && (
          <Card>
            <CardContent className="p-4 space-y-3 text-sm">
              {product.ingredients && (
                <div>
                  <p className="font-semibold text-ink-900 mb-1">
                    Ingrédients
                  </p>
                  <p className="text-ink-700">{product.ingredients}</p>
                </div>
              )}
              {product.allergens && (
                <div>
                  <p className="font-semibold text-ink-900 mb-1 flex items-center gap-1">
                    <AlertCircle className="h-4 w-4 text-warning-500" />
                    Allergènes
                  </p>
                  <p className="text-ink-700">{product.allergens}</p>
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}