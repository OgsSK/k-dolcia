import { resend, EMAIL_FROM, EMAIL_REPLY_TO } from './client'

interface SendEmailParams {
  to: string | string[]
  subject: string
  html: string
  replyTo?: string
}

export async function sendEmail({
  to,
  subject,
  html,
  replyTo,
}: SendEmailParams): Promise<{ success: boolean; error?: string }> {
  if (!resend) {
    console.warn('[email] Resend non configuré, email non envoyé')
    return { success: false, error: 'not configured' }
  }

  try {
    const { error } = await resend.emails.send({
      from: EMAIL_FROM,
      to: Array.isArray(to) ? to : [to],
      subject,
      html,
      replyTo: replyTo ?? EMAIL_REPLY_TO,
    })

    if (error) {
      console.error('[email] Erreur Resend:', error)
      return { success: false, error: error.message }
    }

    return { success: true }
  } catch (err) {
    console.error('[email] Erreur send:', err)
    return {
      success: false,
      error: err instanceof Error ? err.message : 'unknown',
    }
  }
}