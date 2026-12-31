import 'server-only'
import { headers } from 'next/headers'
import { createAdminClient } from '@/lib/supabase/admin'

export const HONEYPOT_FIELD = 'website'
const BLOCKED = 'Vérification de sécurité échouée. Réessayez.'

async function clientIp(): Promise<string> {
  const h = await headers()
  return (h.get('x-forwarded-for')?.split(',')[0] || h.get('x-real-ip') || 'unknown').trim()
}

async function verifyTurnstile(token: string, ip: string, action: string): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY
  if (!secret) return true
  if (!token || token.length > 2048) return false
  try {
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ secret, response: token, remoteip: ip }),
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
    })
    if (!res.ok) return false
    const r = (await res.json()) as { success?: boolean; action?: string }
    return Boolean(r.success) && (!r.action || r.action === action)
  } catch {
    return false
  }
}

async function hit(key: string, max: number, windowSeconds: number): Promise<boolean> {
  const { data, error } = await createAdminClient().rpc('hit_rate_limit' as any, {
    p_key: key,
    p_max: max,
    p_window_seconds: windowSeconds,
  })
  if (error) {
    console.error('[rate-limit]', error.message)
    return true
  }
  return data !== false
}

// Anti-robots : champ piège + captcha Cloudflare + limite de tentatives par IP et par email
export async function checkHuman(
  formData: FormData,
  action: 'login' | 'signup' | 'forgot' | 'resend',
  limits: { perIp: number; perEmail: number; windowSeconds: number }
): Promise<string | null> {
  if (String(formData.get(HONEYPOT_FIELD) ?? '') !== '') return BLOCKED

  const ip = await clientIp()
  const email = String(formData.get('email') ?? '').trim().toLowerCase().slice(0, 320)

  const [ipOk, emailOk] = await Promise.all([
    hit(`${action}:ip:${ip}`, limits.perIp, limits.windowSeconds),
    email ? hit(`${action}:email:${email}`, limits.perEmail, limits.windowSeconds) : true,
  ])
  if (!ipOk || !emailOk) {
    return 'Trop de tentatives. Patientez quelques minutes avant de réessayer.'
  }

  const token = String(formData.get('cf-turnstile-response') ?? '')
  if (!(await verifyTurnstile(token, ip, action))) return BLOCKED
  return null
}
