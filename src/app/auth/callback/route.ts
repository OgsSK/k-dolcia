import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const errorParam = searchParams.get('error')

  // Sécurité open redirect : next doit être un chemin relatif
  const rawNext = searchParams.get('next') ?? '/compte'
  const next =
    rawNext.startsWith('/') && !rawNext.startsWith('//')
      ? rawNext
      : '/compte'

  if (errorParam === 'access_denied' || errorParam === 'invalid_request') {
    return NextResponse.redirect(`${origin}/connexion?error=oauth_failed`)
  }

  if (errorParam || !code) {
    return NextResponse.redirect(
      `${origin}/connexion?error=confirmation_failed`
    )
  }

  const supabase = await createClient()
  const { error } = await supabase.auth.exchangeCodeForSession(code)

  if (error) {
    return NextResponse.redirect(
      `${origin}/connexion?error=confirmation_failed`
    )
  }

  // Fallback : créer le profil si première connexion OAuth
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (user) {
    const { data: profile } = await supabase
      .from('user_profiles')
      .select('id')
      .eq('id', user.id)
      .maybeSingle()

    if (!profile) {
      const admin = createAdminClient()
      const { error: profileError } = await admin
        .from('user_profiles')
        .upsert(
          {
            id: user.id,
            role: 'client',
            first_name:
              user.user_metadata?.given_name ??
              user.user_metadata?.first_name ??
              '',
            last_name:
              user.user_metadata?.family_name ??
              user.user_metadata?.last_name ??
              '',
            phone: user.user_metadata?.phone ?? null,
          },
          { onConflict: 'id' }
        )

      if (profileError) {
        console.error(
          '[auth/callback] profile creation failed:',
          profileError.message
        )
      }
    }
  }

  return NextResponse.redirect(`${origin}${next}`)
}