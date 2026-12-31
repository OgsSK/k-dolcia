import { Suspense } from 'react'
import { redirect } from 'next/navigation'
import { io } from 'next/cache'
import { createClient, getCurrentUser } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { AutoBreadcrumbs } from '@/components/ui/auto-breadcrumbs'
import { ProtectedFallback } from '@/components/layout/protected-fallback'

export const instant = false

async function AccountGate({ children }: { children: React.ReactNode }) {
  await io()

  const user = await getCurrentUser()
  if (!user) redirect('/connexion')

  // Vérifier si le compte a été supprimé
  const admin = createAdminClient()
  const { data: profile } = await admin
    .from('user_profiles')
    .select('deleted_at')
    .eq('id', user.id)
    .maybeSingle()

  if (profile?.deleted_at) {
    const supabase = await createClient()
    await supabase.auth.signOut()
    redirect('/connexion?error=account_deleted')
  }

  return <>{children}</>
}

export default function ProtectedLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <Suspense fallback={<ProtectedFallback />}>
      <AccountGate>
        <AutoBreadcrumbs />
        {children}
      </AccountGate>
    </Suspense>
  )
}
