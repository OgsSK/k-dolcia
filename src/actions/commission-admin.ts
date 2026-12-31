'use server'

import { refresh, revalidatePath } from 'next/cache'
import { createAdminClient } from '@/lib/supabase/admin'
import { requireAdmin } from '@/lib/commission/admin-guard'
import { recomputeOpenOrdersCommission } from '@/lib/commission/rate'
import { hideSellerStores, showSellerStores } from '@/lib/commission/visibility'
import { getSellerCommissionBalance } from '@/lib/seller/balance'
import { notifyAndEmail } from '@/lib/email/notify'

export type CommissionAdminState = { error: string } | { success: true; message?: string }

export async function setStoreCommissionExemptAction(
  storeId: string,
  exempt: boolean,
  note?: string
): Promise<CommissionAdminState> {
  refresh()
  const ctx = await requireAdmin()
  if ('error' in ctx) return { error: ctx.error }

  const admin = createAdminClient()
  const { data: store, error } = await admin
    .from('stores')
    .update({
      commission_exempt: exempt,
      commission_exempt_since: exempt ? new Date().toISOString() : null,
      commission_exempt_note: exempt ? note?.trim().slice(0, 200) || null : null,
    })
    .eq('id', storeId)
    .select('id, name, seller_id, seller_profiles ( user_id )')
    .single()

  if (error || !store) return { error: 'Boutique introuvable' }

  const updated = await recomputeOpenOrdersCommission(storeId)

  const userId = (store as any).seller_profiles?.user_id
  if (userId) {
    await notifyAndEmail({
      userId,
      type: exempt ? 'commission_exempt_on' : 'commission_exempt_off',
      title: exempt ? 'Boutique sans commission 🎁' : 'Commission réactivée',
      body: exempt
        ? `${store.name} ne paie plus de commission sur ses ventes, offert par K'Dolcia.`
        : `La commission K'Dolcia s'applique de nouveau aux commandes de ${store.name}.`,
      data: { href: '/vendeur/finances' },
    }).catch((e) => console.error('[commission] notify exempt failed:', e))
  }

  revalidatePath('/admin/commissions')
  revalidatePath('/vendeur/finances')
  return {
    success: true,
    message: `${updated} commande${updated > 1 ? 's' : ''} en cours recalculée${updated > 1 ? 's' : ''}`,
  }
}

export async function setSellerVisibilityAction(
  sellerId: string,
  visible: boolean
): Promise<CommissionAdminState> {
  refresh()
  const ctx = await requireAdmin()
  if ('error' in ctx) return { error: ctx.error }

  if (visible) {
    await showSellerStores(sellerId)
  } else {
    const balance = await getSellerCommissionBalance(sellerId)
    await hideSellerStores(sellerId, 'manual', balance.balance_due)
  }

  revalidatePath('/', 'layout')
  return { success: true }
}

export async function setStoreCommissionRateAction(
  storeId: string,
  rate: number | null
): Promise<CommissionAdminState> {
  refresh()
  const ctx = await requireAdmin()
  if ('error' in ctx) return { error: ctx.error }
  if (rate !== null && (!Number.isFinite(rate) || rate < 0 || rate > 100)) {
    return { error: 'Taux invalide (entre 0 et 100)' }
  }

  const admin = createAdminClient()
  const { data: store, error } = await admin
    .from('stores')
    .update({ commission_rate: rate })
    .eq('id', storeId)
    .select('id, name, commission_exempt, seller_profiles ( user_id )')
    .single()
  if (error || !store) return { error: 'Boutique introuvable' }

  const updated = await recomputeOpenOrdersCommission(storeId)

  const userId = (store as any).seller_profiles?.user_id
  if (userId && !store.commission_exempt) {
    await notifyAndEmail({
      userId,
      type: 'commission_rate_changed',
      title: 'Votre taux de commission a changé',
      body:
        rate === null
          ? `${store.name} revient au taux standard de K'Dolcia.`
          : `Nouveau taux pour ${store.name} : ${rate.toLocaleString('fr-FR')} %.`,
      data: { href: '/vendeur/finances' },
    }).catch((e) => console.error('[commission] notify rate failed:', e))
  }

  revalidatePath('/admin/commissions')
  revalidatePath('/vendeur/finances')
  return {
    success: true,
    message: `Taux enregistré · ${updated} commande${updated > 1 ? 's' : ''} en cours recalculée${updated > 1 ? 's' : ''}`,
  }
}
