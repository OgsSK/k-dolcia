'use server'

import { refresh, revalidatePath } from 'next/cache'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { generateOtp, OTP_ELIGIBLE_STATUSES } from '@/lib/delivery/otp'

export type OtpActionState =
  | { error: string }
  | { success: true }
  | { success: true; code: string }
  | null

// ============================================================
// RÉGÉNÉRATION CÔTÉ CLIENT
// ============================================================

const regenerateSchema = z.object({ orderId: z.string().uuid() })

export async function regenerateDeliveryOtpAction(
  input: unknown
): Promise<OtpActionState> {
  refresh()
  const parsed = regenerateSchema.safeParse(input)
  if (!parsed.success) return { error: 'Requête invalide' }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Non authentifié' }

  const { data: order } = await supabase
    .from('orders')
    .select('id, client_id, status')
    .eq('id', parsed.data.orderId)
    .maybeSingle()

  if (!order) return { error: 'Commande introuvable' }
  if (order.client_id !== user.id) return { error: 'Non autorisé' }

  if (!OTP_ELIGIBLE_STATUSES.includes(order.status as any)) {
    return {
      error:
        'Impossible de régénérer le code dans le statut actuel de la commande.',
    }
  }

  const admin = createAdminClient()
  const otp = generateOtp()
  const { error } = await admin
    .from('orders')
    .update({
      delivery_otp: otp,
      delivery_otp_generated_at: new Date().toISOString(),
      delivery_otp_attempts: 0,
      delivery_otp_locked_until: null,
    })
    .eq('id', order.id)

  if (error) {
    console.error('[delivery-otp] regenerate failed:', error)
    return { error: 'Erreur lors de la régénération' }
  }

  revalidatePath(`/compte/commandes/${order.id}`)
  return { success: true, code: otp }
}

// ============================================================
// VALIDATION (RPC)
// ============================================================

const validateSchema = z.object({
  orderId: z.string().uuid(),
  otp: z.string().regex(/^\d{6}$/, 'Code à 6 chiffres'),
})

export async function validateDeliveryOtpAction(
  input: unknown
): Promise<OtpActionState> {
  refresh()
  const parsed = validateSchema.safeParse(input)
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message }
  }

  const supabase = await createClient()
  const { data, error } = await supabase.rpc('validate_delivery_otp', {
    p_order_id: parsed.data.orderId,
    p_otp: parsed.data.otp,
  })

  if (error) {
    console.error('[delivery-otp] rpc failed:', error)
    return { error: 'Erreur serveur' }
  }

  const result = data as { valid: boolean; error?: string; status?: string }
  if (!result.valid) return { error: result.error ?? 'Code incorrect' }

  revalidatePath(`/compte/commandes/${parsed.data.orderId}`)
  revalidatePath(`/vendeur/commandes/${parsed.data.orderId}`)
  revalidatePath(`/admin/commandes/${parsed.data.orderId}`)
  revalidatePath('/admin/commandes')
  revalidatePath('/vendeur/commandes')
  return { success: true }
}