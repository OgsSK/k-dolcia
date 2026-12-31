import { redirect } from 'next/navigation'
import { io } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { AutoBreadcrumbs } from '@/components/ui/auto-breadcrumbs'

export const instant = false

export default async function ProtectedLayout({
  children,
}: {
  children: React.ReactNode
}) {
  await io()

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/connexion')

  // Vérifier si le compte a été supprimé
  const admin = createAdminClient()
  const { data: profile } = await admin
    .from('user_profiles')
    .select('deleted_at')
    .eq('id', user.id)
    .maybeSingle()

  if (profile?.deleted_at) {
    await supabase.auth.signOut()
    redirect('/connexion?error=account_deleted')
  }

  return (
    <>
      <AutoBreadcrumbs />
      {children}
    </>
  )
}