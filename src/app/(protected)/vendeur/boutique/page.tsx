// src/app/(protected)/vendeur/boutique/page.tsx

import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { io } from 'next/cache'
import { ArrowLeft, ExternalLink } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { StoreSettingsForm } from '@/components/seller/store-settings-form'
import type { DeliveryZone } from '@/lib/payment/types'

export const metadata: Metadata = { title: 'Ma boutique — Vendeur' }
export const instant = false

export default async function VendeurBoutiquePage() {
  await io()

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/connexion')

  const { data: seller } = await supabase
    .from('seller_profiles')
    .select('id, status, business_name')
    .eq('user_id', user.id)
    .maybeSingle()

  if (!seller) redirect('/vendeur/inscription')

  const { data: store } = await supabase
    .from('stores')
    .select(
      `
      id, name, slug, description, phone, whatsapp_phone, email,
      address_text, city, district, landmark, logo_url, cover_url,
      latitude, longitude,
      accepts_delivery, accepts_pickup, min_preparation_minutes,
      max_concurrent_orders, is_open, is_active, status_note,
      business_hours, moderation_status,
      accepts_cash_on_delivery, accepts_online_payment,
      mobile_money_number, online_payment_instructions,
      mobile_money_provider, mobile_money_provider_label
    `
    )
    .eq('seller_id', seller.id)
    .maybeSingle()

  if (!store) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10">
        <p className="text-sm text-ink-600">
          Aucune boutique trouvée pour votre compte. Contactez le support.
        </p>
      </div>
    )
  }

  // Zones de livraison — order par created_at (display_order n'existe pas)
  const { data: zones, error: zonesError } = await supabase
    .from('delivery_zones')
    .select('*')
    .eq('store_id', store.id)
    .order('created_at', { ascending: false })

  if (zonesError) {
    console.error('[vendeur/boutique] zones select failed:', zonesError)
  }

  // Bornes admin
  const { data: boundsSetting } = await supabase
    .from('platform_settings')
    .select('value')
    .eq('key', 'delivery_fee_bounds')
    .maybeSingle()
  const bv = (boundsSetting?.value ?? {}) as {
    min?: number
    max?: number
  }
  const bounds = {
    min: bv.min ?? 500,
    max: bv.max ?? 5000,
  }

  const isApproved =
    seller.status === 'approved' && store.moderation_status === 'approved'

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 lg:px-8 space-y-6">
      {/* Breadcrumb + actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav className="text-sm text-ink-500" aria-label="Fil d'Ariane">
          <Link href="/vendeur" className="hover:text-berry-600">
            Espace vendeur
          </Link>
          <span className="mx-2 text-ink-300">/</span>
          <span className="text-ink-900">Ma boutique</span>
        </nav>

        <div className="flex items-center gap-3">
          <Link
            href="/vendeur"
            className="inline-flex items-center gap-1.5 text-sm text-ink-500 hover:text-berry-600"
          >
            <ArrowLeft className="h-4 w-4" />
            Retour
          </Link>
          {isApproved && store.is_active && (
            <Link
              href={`/boutiques/${store.slug}`}
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-md border border-cream-300 bg-white px-3 py-1.5 text-sm font-medium text-ink-700 hover:border-berry-300 hover:text-berry-600"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Voir ma boutique
            </Link>
          )}
        </div>
      </div>

      <header>
        <h1 className="font-serif text-3xl font-semibold text-ink-900 tracking-tight">
          Ma boutique
        </h1>
        <p className="mt-2 text-sm text-ink-500">
          Personnalisez votre vitrine, vos horaires, vos zones de livraison et
          vos modes de paiement.
        </p>
      </header>

      <StoreSettingsForm
        store={store as any}
        zones={(zones ?? []) as DeliveryZone[]}
        bounds={bounds}
      />
    </div>
  )
}