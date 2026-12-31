import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import type { Database } from '@/types/database'

const PROTECTED_PREFIXES = ['/compte', '/vendeur', '/admin', '/livreur']
const AUTH_ROUTES = ['/connexion', '/inscription']
const PUBLIC_EXCEPTIONS = ['/livreur/activation']

function hasAuthCookie(request: NextRequest) {
  return request.cookies
    .getAll()
    .some((c) => c.name.startsWith('sb-') && c.name.includes('-auth-token'))
}

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request })
  const pathname = request.nextUrl.pathname

  // Visiteur anonyme : aucun appel réseau à Supabase
  if (!hasAuthCookie(request)) {
    const isProtected =
      !PUBLIC_EXCEPTIONS.some((p) => pathname.startsWith(p)) &&
      PROTECTED_PREFIXES.some((p) => pathname.startsWith(p))
    if (isProtected) {
      const url = request.nextUrl.clone()
      url.pathname = '/connexion'
      url.searchParams.set('redirect', pathname)
      return NextResponse.redirect(url)
    }
    return supabaseResponse
  }

  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          )
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  // getClaims vérifie le JWT localement (clés asymétriques) et rafraîchit la session si besoin
  const { data: claimsData } = await supabase.auth.getClaims()
  const user = claimsData?.claims?.sub ? claimsData.claims : null

  // ⚠️ Ne pas rediriger les requêtes RSC (navigation <Link>).
  // Sinon cliquer sur "Connexion" quand on est déjà loggé ne fait rien :
  // le middleware redirige vers "/" où on est déjà.
  const isRsc =
    request.headers.get('rsc') === '1' ||
    request.nextUrl.searchParams.has('_rsc')

  const isPublicException = PUBLIC_EXCEPTIONS.some((p) =>
    pathname.startsWith(p)
  )
  const isProtected =
    !isPublicException &&
    PROTECTED_PREFIXES.some((p) => pathname.startsWith(p))
  const isAuthRoute = AUTH_ROUTES.some((r) => pathname.startsWith(r))

  if (isProtected && !user) {
    const url = request.nextUrl.clone()
    url.pathname = '/connexion'
    url.searchParams.set('redirect', pathname)
    return NextResponse.redirect(url)
  }

  if (isAuthRoute && user && !isRsc) {
    const url = request.nextUrl.clone()
    url.pathname = '/'
    url.searchParams.delete('redirect')
    return NextResponse.redirect(url)
  }

  return supabaseResponse
}