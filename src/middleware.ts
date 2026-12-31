import { type NextRequest, NextResponse } from 'next/server'
import { updateSession } from '@/lib/supabase/middleware'

interface RateLimitEntry {
  count: number
  resetAt: number
}

const rateLimitStore = new Map<string, RateLimitEntry>()

interface RateLimitConfig {
  limit: number
  windowMs: number
}

const RATE_LIMITS: Record<string, RateLimitConfig> = {
  '/connexion': { limit: 8, windowMs: 10 * 60 * 1000 },
  '/inscription': { limit: 5, windowMs: 10 * 60 * 1000 },
  '/contact': { limit: 5, windowMs: 10 * 60 * 1000 },
  '/vendeur/inscription': { limit: 3, windowMs: 60 * 60 * 1000 },
}

function checkRateLimit(
  ip: string,
  path: string
): { allowed: boolean; retryAfter?: number } {
  const config = RATE_LIMITS[path]
  if (!config) return { allowed: true }

  const key = `${ip}:${path}`
  const now = Date.now()
  const entry = rateLimitStore.get(key)

  if (!entry || entry.resetAt < now) {
    rateLimitStore.set(key, { count: 1, resetAt: now + config.windowMs })
    return { allowed: true }
  }

  if (entry.count >= config.limit) {
    const retryAfter = Math.ceil((entry.resetAt - now) / 1000)
    return { allowed: false, retryAfter }
  }

  entry.count += 1
  return { allowed: true }
}

function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get('x-forwarded-for')
  if (forwarded) return forwarded.split(',')[0].trim()
  const realIp = request.headers.get('x-real-ip')
  if (realIp) return realIp
  return 'unknown'
}

export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname

  if (request.method === 'POST') {
    const ip = getClientIp(request)
    const { allowed, retryAfter } = checkRateLimit(ip, pathname)

    if (!allowed) {
      return new NextResponse(
        JSON.stringify({
          error: 'Trop de tentatives. Réessayez dans quelques minutes.',
        }),
        {
          status: 429,
          headers: {
            'Content-Type': 'application/json',
            'Retry-After': String(retryAfter ?? 60),
          },
        }
      )
    }
  }

  return await updateSession(request)
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|icon|apple-icon|manifest.webmanifest|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)',
  ],
}