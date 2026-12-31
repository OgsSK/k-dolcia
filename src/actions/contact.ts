'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { sendEmail } from '@/lib/email/send'
import { contactNotificationTemplate } from '@/lib/email/templates'
import { EMAIL_REPLY_TO } from '@/lib/email/client'

export type ContactState = { error: string } | { success: true } | null

const schema = z.object({
  category: z.enum([
    'account',
    'order',
    'payment',
    'delivery',
    'product',
    'seller',
    'refund',
    'technical',
    'other',
  ]),
  subject: z.string().min(3, 'Sujet trop court').max(200),
  description: z
    .string()
    .min(10, 'Message trop court (10 caractères minimum)')
    .max(2000),
})

const CATEGORY_LABELS: Record<string, string> = {
  account: 'Mon compte',
  order: 'Une commande',
  payment: 'Un paiement',
  delivery: 'Une livraison',
  product: 'Un produit',
  seller: 'Un vendeur',
  refund: 'Un remboursement',
  technical: 'Problème technique',
  other: 'Autre',
}

export async function submitContactAction(
  input: unknown
): Promise<ContactState> {
  const parsed = schema.safeParse(input)
  if (!parsed.success) return { error: parsed.error.issues[0].message }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) {
    return { error: 'Connectez-vous pour envoyer un message' }
  }

  const { data: profile } = await supabase
    .from('user_profiles')
    .select('first_name, last_name, email')
    .eq('id', user.id)
    .single()

  const ticketNumber = `TKT-${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 6)
    .toUpperCase()}`

  const { error } = await supabase.from('support_tickets').insert({
    ticket_number: ticketNumber,
    created_by: user.id,
    category: parsed.data.category,
    subject: parsed.data.subject,
    description: parsed.data.description,
    status: 'open',
    priority: 2,
  })

  if (error) return { error: "Erreur lors de l'envoi" }

  // Envoie notification email à l'admin (best-effort)
  try {
    const senderName =
      [profile?.first_name, profile?.last_name].filter(Boolean).join(' ') ||
      'Client'
    const { subject, html } = contactNotificationTemplate({
      ticketNumber,
      category: CATEGORY_LABELS[parsed.data.category] ?? parsed.data.category,
      subject: parsed.data.subject,
      description: parsed.data.description,
      senderName,
      senderEmail: profile?.email ?? '—',
    })

    await sendEmail({
      to: EMAIL_REPLY_TO,
      subject,
      html,
      replyTo: profile?.email,
    })
  } catch (err) {
    console.error('[contact] email notification failed:', err)
    // On ne fait pas échouer la création du ticket
  }

  revalidatePath('/admin/support')
  return { success: true }
}