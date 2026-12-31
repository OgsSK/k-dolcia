import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { io } from 'next/cache'
import { Wallet } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { PayoutForm } from '@/components/admin/payout-form'
import { PayoutActions } from '@/components/admin/payout-actions'

export const metadata: Metadata = { title: 'Versements — Admin' }
export const instant = false

const statusLabels: Record<string, string> = {
  pending: 'En attente',
  processing: 'En cours',
  paid: 'Versé',
  failed: 'Échoué',
}

const statusVariants: Record<
  string,
  'default' | 'success' | 'warning' | 'danger' | 'info'
> = {
  pending: 'warning',
  processing: 'info',
  paid: 'success',
  failed: 'danger',
}

export default async function AdminPayoutsPage() {
  await io()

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

  // Sellers avec leur balance
  const { data: sellersRaw } = await supabase
    .from('seller_profiles')
    .select('id, business_name, status')
    .eq('status', 'approved')
    .order('business_name')

  // Calcul balance par seller
  const sellers = await Promise.all(
    (sellersRaw ?? []).map(async (s) => {
      const [ordersRes, payoutsRes] = await Promise.all([
        supabase
          .from('orders')
          .select('seller_net_amount')
          .eq('seller_id', s.id)
          .in('status', ['delivered', 'completed']),
        supabase
          .from('payouts')
          .select('amount')
          .eq('seller_id', s.id)
          .eq('status', 'paid'),
      ])

      const net = (ordersRes.data ?? []).reduce(
        (acc, o: any) => acc + (o.seller_net_amount ?? 0),
        0
      )
      const paid = (payoutsRes.data ?? []).reduce(
        (acc, p: any) => acc + (p.amount ?? 0),
        0
      )
      return {
        id: s.id,
        business_name: s.business_name,
        balance_due: Math.max(0, net - paid),
      }
    })
  )

  // Payouts
  const { data: payoutsRaw } = await supabase
    .from('payouts')
    .select(
      `
      id, amount, status, method, reference,
      period_start, period_end, processed_at, created_at, notes,
      seller_profiles ( business_name )
    `
    )
    .order('created_at', { ascending: false })

  const payouts = payoutsRaw ?? []
  const pending = payouts.filter(
    (p: any) => p.status === 'pending' || p.status === 'processing'
  )
  const done = payouts.filter(
    (p: any) => p.status === 'paid' || p.status === 'failed'
  )

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 lg:px-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink-900">Versements</h1>
        <p className="text-sm text-ink-500 mt-1">
          Créez et suivez les versements aux vendeurs
        </p>
      </div>

      {/* Créer */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Wallet className="h-4 w-4 text-berry-600" />
            Nouveau versement
          </CardTitle>
          <CardDescription>
            Créez un versement pour un vendeur ayant un solde disponible
          </CardDescription>
        </CardHeader>
        <CardContent>
          <PayoutForm sellers={sellers.filter((s) => s.balance_due > 0)} />
        </CardContent>
      </Card>

      {/* En attente */}
      <div>
        <h2 className="text-lg font-semibold text-ink-900 mb-3">
          En attente ({pending.length})
        </h2>
        {pending.length === 0 ? (
          <Card>
            <CardContent className="py-8 text-center text-sm text-ink-400">
              Aucun versement en attente
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-2">
            {pending.map((p: any) => (
              <Card key={p.id}>
                <CardContent className="p-4 flex items-center gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium text-ink-900">
                        {p.seller_profiles?.business_name ?? 'Vendeur'}
                      </span>
                      <Badge
                        variant={statusVariants[p.status] ?? 'default'}
                      >
                        {statusLabels[p.status] ?? p.status}
                      </Badge>
                      <span className="font-bold text-ink-900 tabular-nums">
                        {p.amount.toLocaleString('fr-FR')} F
                      </span>
                    </div>
                    <p className="text-xs text-ink-500 mt-1">
                      Créé le{' '}
                      {new Date(p.created_at).toLocaleDateString('fr-FR')} ·{' '}
                      {p.method}
                      {p.reference && ` · ${p.reference}`}
                    </p>
                    {p.notes && (
                      <p className="text-xs text-ink-500 mt-0.5 italic">
                        {p.notes}
                      </p>
                    )}
                  </div>
                  <PayoutActions payoutId={p.id} status={p.status} />
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Historique */}
      {done.length > 0 && (
        <div>
          <h2 className="text-lg font-semibold text-ink-900 mb-3">
            Historique ({done.length})
          </h2>
          <div className="space-y-2">
            {done.map((p: any) => (
              <Card key={p.id}>
                <CardContent className="p-4 flex items-center gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium text-ink-900">
                        {p.seller_profiles?.business_name ?? 'Vendeur'}
                      </span>
                      <Badge
                        variant={statusVariants[p.status] ?? 'default'}
                      >
                        {statusLabels[p.status] ?? p.status}
                      </Badge>
                      <span className="font-bold text-ink-900 tabular-nums">
                        {p.amount.toLocaleString('fr-FR')} F
                      </span>
                    </div>
                    <p className="text-xs text-ink-500 mt-1">
                      {p.processed_at &&
                        `Versé le ${new Date(p.processed_at).toLocaleDateString('fr-FR')} · `}
                      {p.method}
                      {p.reference && ` · ${p.reference}`}
                    </p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}