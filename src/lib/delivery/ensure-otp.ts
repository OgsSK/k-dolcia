import 'server-only'
import { createAdminClient } from '@/lib/supabase/admin'
import { generateOtp } from '@/lib/delivery/otp'
import { notifyAndEmail } from '@/lib/email/notify'

// Génère le code de remise à l'acceptation (idempotent). Ne renvoie jamais le code.
export async function ensureDeliveryOtpForOrder(orderId: string): Promise<void> {
  const admin = createAdminClient()
  const { data: order } = await admin
    .from('orders')
    .select('id, client_id, delivery_otp, order_number')
    .eq('id', orderId)
    .maybeSingle()

  if (!order || order.delivery_otp) return

  const { error } = await admin
    .from('orders')
    .update({
      delivery_otp: generateOtp(),
      delivery_otp_generated_at: new Date().toISOString(),
      delivery_otp_attempts: 0,
      delivery_otp_locked_until: null,
    })
    .eq('id', orderId)

  if (error) {
    console.error('[delivery-otp] generate failed:', error)
    return
  }

  try {
    await notifyAndEmail({
      userId: order.client_id,
      type: 'delivery_otp_ready',
      title: 'Code de récupération prêt',
      body: `Votre commande ${order.order_number} est acceptée. Consultez votre code de remise dans la commande.`,
      data: { href: `/compte/commandes/${orderId}`, order_id: orderId },
    })
  } catch (err) {
    console.error('[delivery-otp] notify failed:', err)
  }
}
