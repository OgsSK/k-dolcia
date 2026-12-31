import 'server-only'
import { createAdminClient } from '@/lib/supabase/admin'

// Appels planifiés : CRON_SECRET (Vercel) ou jeton stocké en base (pg_cron). Jamais d'accès sans jeton.
export async function isAuthorizedCron(request: Request): Promise<boolean> {
  const auth = request.headers.get('authorization') ?? ''
  if (!auth.startsWith('Bearer ') || auth.length < 20) return false
  if (process.env.CRON_SECRET && auth === `Bearer ${process.env.CRON_SECRET}`) return true
  const { data } = await createAdminClient()
    .from('app_secrets')
    .select('value')
    .eq('key', 'cron_token')
    .maybeSingle()
  const token = typeof data?.value === 'string' ? data.value : null
  return Boolean(token) && auth === `Bearer ${token}`
}
