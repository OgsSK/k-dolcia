// src/app/(protected)/admin/clients/[id]/page.tsx

import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { io } from 'next/cache'
import { ArrowLeft } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ClientSuspensionActions } from '@/components/admin/client-suspension-actions'

export const metadata: Metadata = { title: 'Fiche client — Admin' }
export const instant = false

const orderStatusLabels: Record<string, string> = {
  pending_confirmation: 'En attente',
  accepted: 'Acceptée',
  preparing: 'En préparation',
  ready_for_pickup: 'Prête',
  awaiting_delivery: 'Attente livraison',
  in_delivery: 'En livraison',
  delivered: 'Livrée',
  completed: 'Terminée',
  refused: 'Refusée',
  cancelled: 'Annulée',
  refund_in_progress: 'Remb. en cours',
  refunded: 'Remboursée',
}

export default async function AdminClientDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  await io()
  const { id } = await params

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/connexion')

  const { data: me } = await supabase
    .from('user_profiles')
    .select('role')
    .eq('id', user.id)
    .single()
  if (!me || (me.role !== 'admin' && me.role !== 'super_admin')) redirect('/')

  const { data: client } = await supabase
    .from('user_profiles')
    .select(
      'id, first_name, last_name, email, phone, is_active, suspended_at, suspension_reason, suspended_by, created_at, last_login_at'
    )
    .eq('id', id)
    .eq('role', 'client')
    .maybeSingle()

  if (!client) notFound()

  const { data: orders } = await supabase
    .from('orders')
    .select('id, order_number, status, total, created_at')
    .eq('client_id', client.id)
    .order('created_at', { ascending: false })
    .limit(30)

  const validOrders = (orders ?? []).filter((o: any) =>
    ['delivered', 'completed'].includes(o.status)
  )
  const totalSpent = validOrders.reduce(
    (s: number, o: any) => s + (o.total ?? 0),
    0
  )

  const isSuspended = !!client.suspended_at
  const name =
    [client.first_name, client.last_name].filter(Boolean).join(' ') ||
    'Sans nom'

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 space-y-6">
      <Link
        href="/admin/clients"
        className="inline-flex items-center gap-1 text-sm text-ink-500 hover:text-berry-600"
      >
        <ArrowLeft className="h-4 w-4" /> Retour aux clients
      </Link>

      <div className="flex items-center gap-3">
        <div className="flex-1 min-w-0">
          <h1 className="text-2xl font-bold text-ink-900">{name}</h1>
          <p className="text-sm text-ink-500">
            {client.email}
            {client.phone ? ` · ${client.phone}` : ''}
          </p>
        </div>
        <Badge variant={isSuspended ? 'danger' : 'success'}>
          {isSuspended ? 'Suspendu' : 'Actif'}
        </Badge>
        <ClientSuspensionActions
          clientId={client.id}
          isSuspended={isSuspended}
          reason={client.suspension_reason ?? ''}
        />
      </div>

      {isSuspended && client.suspension_reason && (
        <Card>
          <CardContent className="p-4 text-sm">
            <p className="text-xs uppercase tracking-wider text-danger-600 font-medium">
              Motif de suspension
            </p>
            <p className="text-ink-700 mt-1">{client.suspension_reason}</p>
            <p className="text-xs text-ink-400 mt-2">
              Suspendu le{' '}
              {new Date(client.suspended_at).toLocaleString('fr-FR')}
            </p>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs uppercase tracking-wider text-ink-500">
              Commandes totales
            </p>
            <p className="text-2xl font-bold text-ink-900 mt-1">
              {orders?.length ?? 0}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs uppercase tracking-wider text-ink-500">
              Total dépensé
            </p>
            <p className="text-2xl font-bold text-ink-900 mt-1">
              {totalSpent.toLocaleString('fr-FR')} F
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs uppercase tracking-wider text-ink-500">
              Inscrit le
            </p>
            <p className="text-ink-900 mt-2">
              {new Date(client.created_at).toLocaleDateString('fr-FR')}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Dernières commandes</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-cream-300 text-left text-[11px] uppercase tracking-wider text-ink-500">
                <th className="px-4 py-3">N°</th>
                <th className="px-4 py-3">Statut</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3 text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              {(orders ?? []).map((o: any) => (
                <tr
                  key={o.id}
                  className="border-b border-cream-200 last:border-0"
                >
                  <td className="px-4 py-3">
                    <Link
                      href={`/admin/commandes/${o.id}`}
                      className="font-medium text-ink-900 hover:text-berry-600"
                    >
                      {o.order_number}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-ink-600">
                    {orderStatusLabels[o.status] ?? o.status}
                  </td>
                  <td className="px-4 py-3 text-ink-600">
                    {new Date(o.created_at).toLocaleDateString('fr-FR')}
                  </td>
                  <td className="px-4 py-3 text-right font-medium tabular-nums">
                    {o.total.toLocaleString('fr-FR')} F
                  </td>
                </tr>
              ))}
              {(orders ?? []).length === 0 && (
                <tr>
                  <td
                    colSpan={4}
                    className="px-4 py-8 text-center text-ink-400"
                  >
                    Aucune commande
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  )
}