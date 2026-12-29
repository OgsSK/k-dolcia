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
      stores ( id, name, city, district )
    `
    )
    .order('submitted_at', { ascending: false })

  const pending =
    sellers?.filter(
      (s) => s.status === 'submitted' || s.status === 'under_review'
    ) ?? []
  const others =
    sellers?.filter(
      (s) => s.status !== 'submitted' && s.status !== 'under_review'
    ) ?? []

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-chocolate-900">Vendeurs</h1>
        <p className="text-sm text-gray-600">
          Gérez les candidatures vendeurs
        </p>
      </div>

      <div>
        <h2 className="text-lg font-semibold text-chocolate-900 mb-3">
          En attente ({pending.length})
        </h2>
        {pending.length === 0 ? (
          <Card>
            <CardContent className="py-8 text-center text-sm text-gray-500">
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
                  <p className="text-sm text-gray-700">{seller.description}</p>
                  {seller.stores && seller.stores.length > 0 && (
                    <div className="text-sm text-gray-600 bg-cream-100 rounded-lg p-3">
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

      {others.length > 0 && (
        <div>
          <h2 className="text-lg font-semibold text-chocolate-900 mb-3">
            Historique ({others.length})
          </h2>
          <div className="space-y-2">
            {others.map((seller) => (
              <Card key={seller.id}>
                <CardContent className="py-3 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-chocolate-900">
                      {seller.business_name}
                    </p>
                    <p className="text-xs text-gray-500">
                      {seller.activity_type}
                    </p>
                  </div>
                  <Badge
                    variant={
                      seller.status === 'approved'
                        ? 'success'
                        : seller.status === 'rejected'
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