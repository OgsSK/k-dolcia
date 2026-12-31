import 'server-only'
import { createAdminClient } from '@/lib/supabase/admin'
import { getCurrentUser } from '@/lib/supabase/server'

type Guard =
  | { error: string }
  | { admin: ReturnType<typeof createAdminClient>; user: { id: string } }

export async function requireAdmin(): Promise<Guard> {
  const user = await getCurrentUser()
  if (!user) return { error: 'Non authentifié' }

  const admin = createAdminClient()
  const { data: profile } = await admin
    .from('user_profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  if (!profile || (profile.role !== 'admin' && profile.role !== 'super_admin')) {
    return { error: 'Action réservée aux administrateurs' }
  }

  return { admin, user }
}
