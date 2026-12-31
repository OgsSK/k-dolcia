// src/app/(protected)/boutiques/page.tsx

import type { Metadata } from 'next'
import { io } from 'next/cache'
import { createPublicClient } from '@/lib/supabase/public'
import { createClient } from '@/lib/supabase/server'
import { StoresBrowser } from '@/components/stores/stores-browser'
import type { StoreCardData } from '@/components/stores/store-card'
import type { StoresFilterState } from '@/components/stores/stores-browser'
import { computeStoreStatus } from '@/lib/stores/hours'
import { storeDeliversToDistrict } from '@/lib/stores/matching'

export const metadata: Metadata = {
  title: 'Boutiques',
  description:
    "Découvrez toutes les boutiques de produits sucrés sur K'Dolcia",
}

export const instant = false

export default async function StoresPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string
    pickup?: string
    delivery?: string
    cash?: string
    mobile?: string
    open?: string
    prep?: string
    deliver?: string
  }>
}) {
  await io()
  const sp = await searchParams

  const supabase = createPublicClient()

  // ============================================================
  // 1) Boutiques + zones de livraison
  // ============================================================
  const { data: stores } = await supabase
    .from('stores')
    .select(
      `
      id, slug, name, logo_url, cover_url, city, district,
      average_rating, total_reviews,
      accepts_delivery, accepts_pickup,
      accepts_cash_on_delivery, accepts_online_payment,
      min_preparation_minutes,
      is_open, business_hours, status_note,
      latitude, longitude,
      delivery_zones ( name, city, is_active )
    `
    )
    .eq('is_active', true)
    .eq('moderation_status', 'approved')
    .order('created_at', { ascending: false })

  // ============================================================
  // 2) Adresse par défaut du client connecté (quartier + coords)
  // ============================================================
  let userDistrict: string | null = null
  let userCity: string | null = null
  let defaultPosition: {
    latitude: number
    longitude: number
  } | null = null

  try {
    const auth = await createClient()
    const {
      data: { user },
    } = await auth.auth.getUser()
    if (user) {
      const { data: addr } = await auth
        .from('addresses')
        .select('district, city, latitude, longitude, is_default')
        .eq('user_id', user.id)
        .order('is_default', { ascending: false })
        .limit(1)
        .maybeSingle()

      if (addr) {
        userDistrict = addr.district
        userCity = addr.city
        if (addr.latitude != null && addr.longitude != null) {
          defaultPosition = {
            latitude: Number(addr.latitude),
            longitude: Number(addr.longitude),
          }
        }
      }
    }
  } catch {
    // silencieux — visiteur non connecté
  }

  // ============================================================
  // 3) Mapping → StoreCardData
  // ============================================================
  const cards: StoreCardData[] = (stores ?? []).map((s: any) => {
    const openState = computeStoreStatus({
      is_open: s.is_open,
      business_hours: s.business_hours,
      status_note: s.status_note,
    })

    const zones = (s.delivery_zones ?? []) as Array<{
      name: string
      city: string | null
      is_active: boolean
    }>

    // Livre chez le client seulement si la boutique accepte la livraison
    // ET qu'une de ses zones actives matche le quartier du client.
    const deliversToUser =
      !!s.accepts_delivery &&
      storeDeliversToDistrict(zones, userDistrict, userCity)

    return {
      id: s.id,
      slug: s.slug,
      name: s.name,
      logo_url: s.logo_url,
      cover_url: s.cover_url,
      city: s.city,
      district: s.district,
      average_rating: s.average_rating ?? 0,
      total_reviews: s.total_reviews ?? 0,
      accepts_delivery: !!s.accepts_delivery,
      accepts_pickup: !!s.accepts_pickup,
      accepts_cash_on_delivery: !!s.accepts_cash_on_delivery,
      accepts_online_payment: !!s.accepts_online_payment,
      min_preparation_minutes: s.min_preparation_minutes ?? null,
      is_open: !!s.is_open,
      is_open_now: openState.isOpen,
      latitude: s.latitude != null ? Number(s.latitude) : null,
      longitude: s.longitude != null ? Number(s.longitude) : null,
      delivers_to_user: deliversToUser,
    }
  })

  const initialFilters: Partial<StoresFilterState> = {
    pickup: sp.pickup === '1',
    delivery: sp.delivery === '1',
    cash: sp.cash === '1',
    mobile: sp.mobile === '1',
    openNow: sp.open === '1',
    prepMax: sp.prep === '30' ? 30 : sp.prep === '60' ? 60 : 0,
    deliversToMe: sp.deliver === '1',
  }

  const hasUserAddress = Boolean(userDistrict || userCity)

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 lg:px-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-ink-900">Boutiques</h1>
        <p className="text-ink-500 mt-2">
          Trouvez la boutique idéale selon vos besoins
        </p>
      </div>

      <StoresBrowser
        stores={cards}
        initialQuery={sp.q ?? ''}
        initialFilters={initialFilters}
        defaultPosition={defaultPosition}
        hasUserAddress={hasUserAddress}
      />
    </div>
  )
}