// src/app/(protected)/admin/parametres/page.tsx

import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { io } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { AdminSettingsForm } from '@/components/admin/admin-settings-form'
import { ContactSettingsForm } from '@/components/admin/contact-settings-form'
import { DeliveryFeeBoundsForm } from '@/components/admin/delivery-fee-bounds-form'
import { getContactInfo } from '@/lib/settings/contact'

export const metadata: Metadata = { title: 'Paramètres — Admin' }
export const instant = false

export default async function AdminSettingsPage() {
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

  const { data: settings } = await supabase
    .from('platform_settings')
    .select('key, value, description')

  const map: Record<string, any> = {}
  for (const s of settings ?? []) {
    map[s.key] = s.value
  }

  const commissionRate = map.default_commission_rate?.rate ?? 10
  const contactInfo = await getContactInfo()

  // ✅ Bornes livraison (fallback 500 / 5000 si non configurées)
  const boundsRaw = map.delivery_fee_bounds ?? {}
  const boundsMin =
    typeof boundsRaw.min === 'number' ? boundsRaw.min : 500
  const boundsMax =
    typeof boundsRaw.max === 'number' ? boundsRaw.max : 5000

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 lg:px-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink-900">Paramètres</h1>
        <p className="text-sm text-ink-500 mt-1">
          Configuration générale de la plateforme
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Commission standard</CardTitle>
        </CardHeader>
        <CardContent>
          <AdminSettingsForm
            settingKey="default_commission_rate"
            initialValue={commissionRate}
            type="commission"
          />
        </CardContent>
      </Card>

      {/* ✅ Bornes de frais de livraison */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Livraison</CardTitle>
        </CardHeader>
        <CardContent>
          <DeliveryFeeBoundsForm min={boundsMin} max={boundsMax} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Coordonnées de contact
          </CardTitle>
          <p className="text-xs text-ink-500 mt-1">
            Affichées sur la page Contact et les mentions légales.
          </p>
        </CardHeader>
        <CardContent>
          <ContactSettingsForm initial={contactInfo} />
        </CardContent>
      </Card>
    </div>
  )
}