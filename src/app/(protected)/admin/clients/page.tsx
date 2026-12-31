import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { io } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import {
  ClientsSearch,
  type AdminClientRow,
} from '@/components/admin/clients-search'

export const metadata: Metadata = { title: 'Clients — Admin' }
export const instant = false

export default async function AdminClientsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string }>
}) {
  await io()
  const sp = await searchParams

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/connexion')

  const { data: profile } = await supabase
    .from('user_profiles')
    .select('role')
    .eq('id', user.id)
    .single()
  if (
    !profile ||
    (profile.role !== 'admin' && profile.role !== 'super_admin')
  ) {
    redirect('/')
  }

  // ✅ On charge TOUS les clients : le filtrage se fait côté client, en direct.
  const { data: clients } = await supabase
    .from('user_profiles')
    .select(
      'id, first_name, last_name, email, phone, is_active, suspended_at, suspension_reason, created_at'
    )
    .eq('role', 'client')
    .order('created_at', { ascending: false })

  const list: AdminClientRow[] = (clients ?? []) as AdminClientRow[]

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 lg:px-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink-900">Clients</h1>
        <p className="text-sm text-ink-500 mt-1">
          Gérez les comptes clients de la plateforme
        </p>
      </div>

      <ClientsSearch
        clients={list}
        initialQuery={sp.q ?? ''}
        initialStatus={sp.status ?? ''}
      />
    </div>
  )
}