// src/lib/email/client.ts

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

// ============================================================
// URL publique utilisée dans les emails (liens, CTA, images).
// ============================================================
// ⚠️ Un ancien déploiement Render (k-dolcia.onrender.com) a laissé
//    une env var NEXT_PUBLIC_SITE_URL pointant sur Render. On ne
//    fait plus confiance aveuglément : on refuse toute URL qui
//    contient "onrender.com" et on retombe sur le domaine de prod.
const CANONICAL_SITE_URL = 'https://kdolcia.actoos.com'

function normalizeBase(url: string): string {
  return url.replace(/\/+$/, '') // retire les / finaux
}

function resolveSiteUrl(): string {
  const raw = (process.env.NEXT_PUBLIC_SITE_URL ?? '').trim()
  if (!raw) return CANONICAL_SITE_URL
  if (raw.includes('onrender.com')) return CANONICAL_SITE_URL
  return normalizeBase(raw)
}

export const SITE_URL = resolveSiteUrl()

export function buildUrl(path: string): string {
  if (!path) return SITE_URL
  if (path.startsWith('http')) return path
  const p = path.startsWith('/') ? path : `/${path}`
  return `${SITE_URL}${p}`
}