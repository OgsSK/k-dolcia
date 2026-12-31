import 'server-only'
import { createAdminClient } from '@/lib/supabase/admin'
import { notifyAndEmail } from '@/lib/email/notify'
import {
  commissionRestoredTemplate,
  commissionSuspendedTemplate,
} from '@/lib/email/templates'
import { fcfa } from './config'

async function getSeller(sellerId: string) {
  const admin = createAdminClient()
  const { data } = await admin
    .from('seller_profiles')
    .select('id, user_id, business_name')
    .eq('id', sellerId)
    .single()
  return data
}

// Masque toutes les boutiques du vendeur (catalogue, recherche, commandes)
export async function hideSellerStores(
  sellerId: string,
  mode: 'auto' | 'manual',
  amountDue: number
) {
  const admin = createAdminClient()
  const { data: hidden } = await admin
    .from('stores')
    .update({
      commission_suspended_at: new Date().toISOString(),
      commission_suspended_mode: mode,
    })
    .eq('seller_id', sellerId)
    .is('commission_suspended_at', null)
    .select('id')

  if (!hidden?.length) return false

  const seller = await getSeller(sellerId)
  if (seller) {
    await notifyAndEmail({
      userId: seller.user_id,
      type: 'commission_store_hidden',
      title: 'Boutique masquée — commission impayée',
      body: `Votre boutique n'est plus visible. Réglez ${fcfa(amountDue)} pour la faire réapparaître.`,
      data: { href: '/vendeur/finances' },
      email: commissionSuspendedTemplate({
        businessName: seller.business_name,
        amount: amountDue,
        manual: mode === 'manual',
      }),
    }).catch((e) => console.error('[commission] notify hide failed:', e))
  }
  return true
}

export async function showSellerStores(sellerId: string) {
  const admin = createAdminClient()
  const { data: shown } = await admin
    .from('stores')
    .update({ commission_suspended_at: null, commission_suspended_mode: null })
    .eq('seller_id', sellerId)
    .not('commission_suspended_at', 'is', null)
    .select('id')

  if (!shown?.length) return false

  const seller = await getSeller(sellerId)
  if (seller) {
    await notifyAndEmail({
      userId: seller.user_id,
      type: 'commission_store_restored',
      title: 'Boutique de nouveau visible ✅',
      body: 'Votre boutique est de nouveau visible par les clients.',
      data: { href: '/vendeur' },
      email: commissionRestoredTemplate({ businessName: seller.business_name }),
    }).catch((e) => console.error('[commission] notify show failed:', e))
  }
  return true
}

// Remet à zéro le cycle de relance quand la dette facturée est soldée
export async function clearCommissionCycle(sellerId: string) {
  const admin = createAdminClient()
  await admin
    .from('seller_profiles')
    .update({
      commission_invoice_amount: null,
      commission_due_at: null,
      commission_overdue_since: null,
      commission_last_reminder_at: null,
      commission_pre_reminder_at: null,
    })
    .eq('id', sellerId)
}
