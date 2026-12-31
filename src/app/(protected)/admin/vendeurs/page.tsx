import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { io } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { SellerApprovalActions } from '@/components/admin/seller-approval-actions'
import { SellerSuspensionActions } from '@/components/admin/seller-suspension-actions'

export const metadata: Metadata = {
  title: 'Vendeurs — Admin',
}

export const instant = false

export default async function AdminSellersPage() {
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

  const { data: sellers } = await supabase
    .from('seller_profiles')
    .select(
      `
      id,
      business_name,
      activity_type,
      description,
      contact_phone,
      status,
      submitted_at,
      approved_at,
      rejected_reason,
      suspension_reason,
      suspended_at,
      stores ( id, name, city, district )
    `
    )
    .order('submitted_at', { ascending: false })

  const pending =
    sellers?.filter((s) =>
      ['submitted', 'under_review', 'info_requested'].includes(s.status)
    ) ?? []
  const suspended = sellers?.filter((s) => s.status === 'suspended') ?? []
  const approved = sellers?.filter((s) => s.status === 'approved') ?? []
  const others =
    sellers?.filter(
      (s) =>
        ![
          'submitted',
          'under_review',
          'info_requested',
          'approved',
          'suspended',
        ].includes(s.status)
    ) ?? []

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-ink-900">Vendeurs</h1>
        <p className="text-sm text-ink-500">
          Gérez les candidatures, approbations et suspensions
        </p>
      </div>

      {/* ===== En attente ===== */}
      <div>
        <h2 className="text-lg font-semibold text-ink-900 mb-3">
          En attente ({pending.length})
        </h2>
        {pending.length === 0 ? (
          <Card>
            <CardContent className="py-8 text-center text-sm text-ink-400">
              Aucune candidature en attente
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {pending.map((seller) => (
              <Card key={seller.id}>
                <CardHeader>
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <CardTitle className="text-base">
                        {seller.business_name}
                      </CardTitle>
                      <CardDescription>
                        {seller.activity_type} · {seller.contact_phone}
                      </CardDescription>
                    </div>
                    <Badge variant="warning">{seller.status}</Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-sm text-ink-700">{seller.description}</p>
                  {seller.stores && seller.stores.length > 0 && (
                    <div className="text-sm text-ink-500 bg-cream-100 rounded-lg p-3">
                      <p className="font-medium mb-1">Boutique :</p>
                      {seller.stores.map((s: any) => (
                        <p key={s.id}>
                          {s.name} — {s.district}, {s.city}
                        </p>
                      ))}
                    </div>
                  )}
                  <SellerApprovalActions sellerId={seller.id} />
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* ===== Suspendus ===== */}
      {suspended.length > 0 && (
        <div>
          <h2 className="text-lg font-semibold text-ink-900 mb-3">
            Suspendus ({suspended.length})
          </h2>
          <div className="space-y-3">
            {suspended.map((seller) => (
              <Card key={seller.id}>
                <CardHeader>
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <CardTitle className="text-base">
                        {seller.business_name}
                      </CardTitle>
                      <CardDescription>
                        {seller.activity_type}
                        {seller.stores && seller.stores[0] && (
                          <> · {seller.stores[0].name}</>
                        )}
                      </CardDescription>
                    </div>
                    <Badge variant="danger">suspendu</Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {seller.suspension_reason && (
                    <div className="text-sm bg-cream-100 border border-cream-300 rounded-lg p-3">
                      <p className="font-medium text-ink-900 mb-1">
                        Motif :
                      </p>
                      <p className="text-ink-700">
                        {seller.suspension_reason}
                      </p>
                      {seller.suspended_at && (
                        <p className="text-xs text-ink-500 mt-2">
                          Suspendu le{' '}
                          {new Date(seller.suspended_at).toLocaleDateString(
                            'fr-FR',
                            {
                              day: '2-digit',
                              month: 'long',
                              year: 'numeric',
                            }
                          )}
                        </p>
                      )}
                    </div>
                  )}
                  <SellerSuspensionActions
                    sellerId={seller.id}
                    status="suspended"
                  />
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* ===== Approuvés ===== */}
      {approved.length > 0 && (
        <div>
          <h2 className="text-lg font-semibold text-ink-900 mb-3">
            Actifs ({approved.length})
          </h2>
          <div className="space-y-2">
            {approved.map((seller) => (
              <Card key={seller.id}>
                <CardContent className="py-3 space-y-3">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-medium text-ink-900">
                        {seller.business_name}
                      </p>
                      <p className="text-xs text-ink-400">
                        {seller.activity_type}
                        {seller.stores && seller.stores[0] && (
                          <> · {seller.stores[0].name}</>
                        )}
                      </p>
                    </div>
                    <Badge variant="success">approuvé</Badge>
                  </div>
                  <SellerSuspensionActions
                    sellerId={seller.id}
                    status="approved"
                  />
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* ===== Historique ===== */}
      {others.length > 0 && (
        <div>
          <h2 className="text-lg font-semibold text-ink-900 mb-3">
            Historique ({others.length})
          </h2>
          <div className="space-y-2">
            {others.map((seller) => (
              <Card key={seller.id}>
                <CardContent className="py-3 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-ink-900">
                      {seller.business_name}
                    </p>
                    <p className="text-xs text-ink-400">
                      {seller.activity_type}
                    </p>
                  </div>
                  <Badge
                    variant={
                      seller.status === 'rejected' ||
                      seller.status === 'disabled'
                        ? 'danger'
                        : 'default'
                    }
                  >
                    {seller.status}
                  </Badge>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}