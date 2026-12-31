import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import type { Database } from '@/types/database'

const PROTECTED_PREFIXES = ['/compte', '/vendeur', '/admin', '/livreur']
const AUTH_ROUTES = ['/connexion', '/inscription']
const PUBLIC_EXCEPTIONS = ['/livreur/activation']

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request })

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

  const {
    data: { user },
  } = await supabase.auth.getUser()

  const pathname = request.nextUrl.pathname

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