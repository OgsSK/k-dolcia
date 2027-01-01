// src/app/(protected)/vendeur/livreurs/page.tsx

import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { Users, Mail, Phone, ArrowLeft } from 'lucide-react'
import { createClient, getCurrentUser } from '@/lib/supabase/server'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { DriverInviteForm } from '@/components/seller/driver-invite-form'
import { DriverRowActions } from '@/components/seller/driver-row-actions'
import { AutoAssignToggle } from '@/components/seller/auto-assign-toggle'
import {
  buildInvitationUrl,
  isInvitationExpired,
} from '@/lib/drivers/invitation'
import { CopyButton } from '@/components/ui/copy-button'

export const metadata: Metadata = { title: 'Mes livreurs' }
export const instant = false

export default async function SellerDriversPage() {
  const supabase = await createClient()
  const user = await getCurrentUser()
  if (!user) redirect('/connexion')

  const { data: sp } = await supabase
    .from('seller_profiles')
    .select('id')
    .eq('user_id', user.id)
    .maybeSingle()
  if (!sp) redirect('/')

  const { data: store } = await supabase
    .from('stores')
    .select('id, name, auto_assign_drivers')
    .eq('seller_id', sp.id)
    .is('deleted_at', null) // ✅ filtre les boutiques soft-deleted
    .maybeSingle()
  if (!store) redirect('/')

  const { data: drivers } = await supabase
    .from('drivers')
    .select(
      'id, full_name, email, phone, is_active, is_suspended, is_primary, invite_token, invite_expires_at, invited_at, activated_at'
    )
    .eq('store_id', store.id)
    .order('created_at', { ascending: false })

  const list = drivers ?? []
  const activeCount = list.filter(
    (d: any) => d.is_active && !d.is_suspended
  ).length
  const primaryDriver = list.find((d: any) => d.is_primary)

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 space-y-6">
      <Link
        href="/vendeur"
        className="inline-flex items-center gap-1 text-sm text-berry-600 hover:underline"
      >
        <ArrowLeft className="h-4 w-4" />
        Retour au tableau de bord
      </Link>

      <div>
        <h1 className="text-2xl font-bold text-ink-900 flex items-center gap-2">
          <Users className="h-6 w-6 text-berry-600" />
          Mes livreurs
        </h1>
        <p className="text-sm text-ink-500 mt-1">
          Invitez des livreurs à rejoindre votre boutique. Ils recevront les
          commandes que vous leur assignez.
        </p>
      </div>

      <DriverInviteForm />

      {/* Configuration auto-assignation */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Assignation automatique
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <AutoAssignToggle enabled={Boolean(store.auto_assign_drivers)} />
            <p className="text-xs text-ink-500 max-w-md">
              {store.auto_assign_drivers
                ? primaryDriver
                  ? `Toutes les commandes en livraison seront assignées à votre livreur phare (${primaryDriver.full_name || primaryDriver.email}).`
                  : activeCount === 1
                  ? 'Une commande en livraison est automatiquement assignée à votre unique livreur actif.'
                  : activeCount === 0
                  ? 'Aucun livreur actif : aucune assignation automatique possible.'
                  : 'Plusieurs livreurs actifs : vous devez choisir le livreur phare ou assigner manuellement.'
                : 'Auto-assignation désactivée : vous assignez chaque commande manuellement.'}
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Livreurs ({list.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {list.length === 0 ? (
            <p className="text-sm text-ink-500 text-center py-6">
              Aucun livreur pour l’instant. Invitez-en un ci-dessus.
            </p>
          ) : (
            <div className="space-y-3">
              {list.map((d: any) => {
                const isPending = !d.is_active && !!d.invite_token
                const expired =
                  isPending && isInvitationExpired(d.invite_expires_at)

                let badgeLabel = 'Actif'
                let badgeVariant: 'success' | 'warning' | 'danger' =
                  'success'
                if (!d.is_active) {
                  badgeLabel = expired
                    ? 'Invitation expirée'
                    : 'Invitation en attente'
                  badgeVariant = expired ? 'danger' : 'warning'
                } else if (d.is_suspended) {
                  badgeLabel = 'Suspendu'
                  badgeVariant = 'danger'
                }

                const inviteUrl = isPending
                  ? buildInvitationUrl(d.invite_token)
                  : null

                return (
                  <div
                    key={d.id}
                    className="rounded-lg border border-cream-300 p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3 flex-wrap">
                      <div className="min-w-0">
                        <p className="font-medium text-ink-900 flex items-center gap-2">
                          {d.full_name || d.email}
                          {d.is_primary && (
                            <Badge variant="default">
                              ⭐ Livreur phare
                            </Badge>
                          )}
                        </p>
                        <div className="flex items-center gap-3 text-xs text-ink-500 mt-1 flex-wrap">
                          <span className="inline-flex items-center gap-1">
                            <Mail className="h-3 w-3" />
                            {d.email}
                          </span>
                          {d.phone && (
                            <span className="inline-flex items-center gap-1">
                              <Phone className="h-3 w-3" />
                              {d.phone}
                            </span>
                          )}
                        </div>
                      </div>
                      <Badge variant={badgeVariant}>{badgeLabel}</Badge>
                    </div>

                    {inviteUrl && (
                      <div className="flex items-center gap-2 bg-cream-50 rounded-md p-2">
                        <code className="text-xs flex-1 truncate text-ink-600">
                          {inviteUrl}
                        </code>
                        <CopyButton value={inviteUrl} label="Copier le lien" />
                      </div>
                    )}

                    <DriverRowActions driver={d} />
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}