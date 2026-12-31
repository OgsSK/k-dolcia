import { Resend } from 'resend'

const apiKey = process.env.RESEND_API_KEY

if (!apiKey) {
  console.warn(
    '[email] RESEND_API_KEY manquant — les emails seront désactivés'
  )
}

export const resend = apiKey ? new Resend(apiKey) : null

export const EMAIL_FROM =
  process.env.RESEND_FROM_EMAIL ?? "K'Dolcia <contact@exemple.com>"

export const EMAIL_REPLY_TO =
  process.env.RESEND_ADMIN_EMAIL ?? 'contact@exemple.com'

export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ?? 'https://kdolcia.actoos.com'

export function buildUrl(path: string): string {
  if (path.startsWith('http')) return path
  return `${SITE_URL}${path}`
}