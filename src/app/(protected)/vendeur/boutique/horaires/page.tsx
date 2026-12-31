import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { io } from 'next/cache'
import { ArrowLeft } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { StoreHoursEditor } from '@/components/seller/store-hours-editor'
import { ClosuresManager } from '@/components/seller/closures-manager'

export const metadata: Metadata = { title: 'Horaires' }
export const instant = false

export default async function StoreHoursPage() {
  await io()

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/connexion')

  const { data: seller } = await supabase
    .from('seller_profiles')
    .select('id, status')
    .eq('user_id', user.id)
    .maybeSingle()

  if (!seller || seller.status !== 'approved') redirect('/vendeur')

  const { data: store } = await supabase
    .from('stores')
    .select('id')
    .eq('seller_id', seller.id)
    .maybeSingle()

  if (!store) redirect('/vendeur')

  const [hoursRes, closuresRes] = await Promise.all([
    supabase
      .from('store_hours')
      .select('day_of_week, open_time, close_time, is_closed')
      .eq('store_id', store.id),
    supabase
      .from('store_closures')
      .select('id, start_date, end_date, reason')
      .eq('store_id', store.id)
      .order('start_date', { ascending: false }),
  ])

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 lg:px-8 space-y-6">
      <Link
        href="/vendeur/boutique"
        className="inline-flex items-center gap-1 text-sm text-berry-600 hover:underline"
      >
        <ArrowLeft className="h-4 w-4" />
        Retour à ma boutique
      </Link>

      <div>
        <h1 className="text-2xl font-bold text-ink-900">Horaires</h1>
        <p className="text-sm text-ink-500 mt-1">
          Définissez vos jours et heures d&apos;ouverture
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Horaires hebdomadaires</CardTitle>
          <CardDescription>
            Ces horaires sont utilisés pour indiquer si votre boutique est
            ouverte
          </CardDescription>
        </CardHeader>
        <CardContent>
          <StoreHoursEditor
            initialHours={(hoursRes.data ?? []).map((h: any) => ({
              day_of_week: h.day_of_week,
              open_time: h.open_time,
              close_time: h.close_time,
              is_closed: h.is_closed,
            }))}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Fermetures exceptionnelles
          </CardTitle>
          <CardDescription>
            Congés, jours fériés, événements — votre boutique sera signalée
            fermée automatiquement
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ClosuresManager
            closures={(closuresRes.data ?? []).map((c: any) => ({
              id: c.id,
              start_date: c.start_date,
              end_date: c.end_date,
              reason: c.reason,
            }))}
          />
        </CardContent>
      </Card>
    </div>
  )
}