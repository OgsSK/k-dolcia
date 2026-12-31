// src/lib/email/raw.ts
// Envoi d'email transactionnel SANS notification in-app.
// Utilisé quand le destinataire n'a pas encore de compte (ex: invitation livreur).

import { resend, EMAIL_FROM, EMAIL_REPLY_TO } from './client'

export async function sendRawEmail(params: {
  to: string
  subject: string
  html: string
}): Promise<{ success: true } | { error: string }> {
  if (!resend) {
    console.error(
      '[email/raw] Resend non configuré (RESEND_API_KEY manquant)'
    )
    return { error: 'Configuration email manquante' }
  }

  try {
    const { error } = await resend.emails.send({
      from: EMAIL_FROM,
      to: params.to,
      replyTo: EMAIL_REPLY_TO,
      subject: params.subject,
      html: params.html,
    })

    if (error) {
      console.error('[email/raw] send failed:', error)
      return { error: error.message ?? 'Erreur envoi' }
    }

    return { success: true }
  } catch (err) {
    console.error('[email/raw] send exception:', err)
    return { error: 'Erreur envoi' }
  }
}