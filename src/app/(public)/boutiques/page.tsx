import type { Metadata } from 'next'
import { io } from 'next/cache'
import { createPublicClient } from '@/lib/supabase/public'
import { StoreCard, type StoreCardData } from '@/components/stores/store-card'

export const metadata: Metadata = {
  title: 'Boutiques',
  description: 'Découvrez toutes les boutiques de produits sucrés sur K\'Dolcia',
}

export const instant = false

export default async function StoresPage() {
  await io()

  const supabase = createPublicClient()
  const { data: stores } = await supabase
    .from('stores')
    .select(
      'id, slug, name, logo_url, cover_url, city, district, average_rating, total_reviews'
    )
    .eq('is_active', true)
    .eq('moderation_status', 'approved')
    .order('created_at', { ascending: false })

  const cards: StoreCardData[] = (stores ?? []).map((s: any) => ({
    id: s.id,
    slug: s.slug,
    name: s.name,
    logo_url: s.logo_url,
    cover_url: s.cover_url,
    city: s.city,
    district: s.district,
    average_rating: s.average_rating ?? 0,
    total_reviews: s.total_reviews ?? 0,
  }))

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 lg:px-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-chocolate-900">Boutiques</h1>
        <p className="text-gray-600 mt-2">
          {cards.length} boutique{cards.length > 1 ? 's' : ''} disponible
          {cards.length > 1 ? 's' : ''}
        </p>
      </div>

      {cards.length === 0 ? (
        <div className="rounded-xl border border-chocolate-100 bg-white p-12 text-center">
          <p className="text-chocolate-900 font-medium">
            Aucune boutique disponible pour le moment
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map((s) => (
            <StoreCard key={s.id} store={s} />
          ))}
        </div>
      )}
    </div>
  )
}