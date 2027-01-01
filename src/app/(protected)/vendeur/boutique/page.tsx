// src/app/(protected)/vendeur/boutique/page.tsx

import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { io } from 'next/cache'
import { ArrowLeft, ExternalLink } from 'lucide-react'
import { createClient, getCurrentUser } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { StoreSettingsForm } from '@/components/seller/store-settings-form'
import { StoreDangerZone } from '@/components/seller/store-danger-zone'
import type { DeliveryZone } from '@/lib/payment/types'

export const metadata: Metadata = { title: 'Ma boutique — Vendeur' }
export const instant = false

export default async function VendeurBoutiquePage() {
  await io()

  const supabase = await createClient()
  const user = await getCurrentUser()
  if (!user) redirect('/connexion')

  // ✅ Ajout deleted_at
  const { data: seller } = await supabase
    .from('seller_profiles')
    .select('id, status, business_name, deleted_at')
    .eq('user_id', user.id)
    .maybeSingle()

  if (!seller) redirect('/vendeur/inscription')

  // ✅ Nouveau : vendeur downgradé (dernière boutique supprimée) → home
  if (seller.deleted_at) redirect('/')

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
      mobile_money_provider, mobile_money_provider_label,
      is_manually_closed, deleted_at
    `
    )
    .eq('seller_id', seller.id)
    .is('deleted_at', null)
    .maybeSingle()

  if (!store) {
    // Cas rare : vendeur approuvé sans boutique active.
    // (Impossible après backfill, mais filet de sécurité.)
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 space-y-3">
        <h1 className="font-serif text-2xl font-semibold text-ink-900">
          Aucune boutique active
        </h1>
        <p className="text-sm text-ink-600">
          Aucune boutique active n’est associée à votre compte. Contactez le
          support si vous pensez qu’il s’agit d’une erreur.
        </p>
        <Link
          href="/"
          className="text-sm text-berry-600 hover:underline inline-block"
        >
          Retour à l’accueil
        </Link>
      </div>
    )
  }

  // Zones de livraison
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

  // Blockers de suppression (RPC restreinte → admin)
  const admin = createAdminClient()
  const { data: blockersRaw } = await admin
    .rpc('store_deletion_blockers', { p_store_id: store.id })
    .single()

  const blockers = {
    can_delete: Boolean((blockersRaw as any)?.can_delete ?? false),
    commission_due: Number((blockersRaw as any)?.commission_due ?? 0),
    active_orders: Number((blockersRaw as any)?.active_orders ?? 0),
    pending_orders_paid: Number(
      (blockersRaw as any)?.pending_orders_paid ?? 0
    ),
    pending_orders_unpaid: Number(
      (blockersRaw as any)?.pending_orders_unpaid ?? 0
    ),
    open_refunds: Number((blockersRaw as any)?.open_refunds ?? 0),
    pending_payouts: Number((blockersRaw as any)?.pending_payouts ?? 0),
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
          {isApproved && store.is_active && !(store as any).deleted_at && (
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

      <StoreDangerZone
        store={{
          id: store.id,
          name: store.name,
          slug: store.slug,
          is_active: Boolean(store.is_active),
          is_manually_closed: Boolean((store as any).is_manually_closed),
        }}
        blockers={blockers}
      />
    </div>
  )
}