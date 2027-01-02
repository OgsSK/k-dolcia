// src/app/(protected)/admin/apparence/page.tsx

import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { io } from 'next/cache'
import { Palette } from 'lucide-react'
import { createClient, getCurrentUser } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  HeroSlidesManager,
  type EditableSlide,
} from '@/components/admin/hero-slides-manager'

export const metadata: Metadata = { title: 'Apparence — Admin' }
export const instant = false

export default async function AdminAppearancePage() {
  await io()
  const supabase = await createClient()
  const user = await getCurrentUser()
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

  const admin = createAdminClient()

  const [{ data: slidesRaw }, { data: global }] = await Promise.all([
    admin
      .from('hero_slides')
      .select(
        'id, media_type, media_url, poster_url, media_alt, eyebrow, title, subtitle, cta_primary_label, cta_primary_href, cta_secondary_label, cta_secondary_href, duration_ms, is_active'
      )
      .order('display_order', { ascending: true }),
    admin
      .from('hero_settings')
      .select('autoplay_enabled, transition_ms')
      .eq('id', 1)
      .maybeSingle(),
  ])

  const slides: EditableSlide[] = (slidesRaw ?? []).map((s: any) => ({
    id: s.id,
    media_type: s.media_type,
    media_url: s.media_url,
    poster_url: s.poster_url ?? '',
    media_alt: s.media_alt ?? '',
    eyebrow: s.eyebrow ?? '',
    title: s.title,
    subtitle: s.subtitle ?? '',
    cta_primary_label: s.cta_primary_label ?? '',
    cta_primary_href: s.cta_primary_href ?? '',
    cta_secondary_label: s.cta_secondary_label ?? '',
    cta_secondary_href: s.cta_secondary_href ?? '',
    duration_ms: s.duration_ms,
    is_active: s.is_active,
  }))

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 space-y-6">
      <div className="flex items-center gap-3">
        <Palette className="h-6 w-6 text-berry-600" />
        <div>
          <h1 className="text-2xl font-bold text-ink-900">Apparence</h1>
          <p className="text-sm text-ink-500 mt-1">
            Contenu de la page d&apos;accueil
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Hero de la page d&apos;accueil
          </CardTitle>
          <CardDescription>
            Carrousel multi-médias : mélangez photos et vidéos, choisissez le
            temps d&apos;affichage et l&apos;ordre de chaque média, définissez
            ses textes et boutons. Sur mobile, la vidéo est remplacée par son
            image poster. Sur desktop, la vidéo joue en boucle (sans son).
          </CardDescription>
        </CardHeader>
        <CardContent>
          <HeroSlidesManager
            initialSlides={slides}
            initialGlobal={{
              autoplay_enabled: global?.autoplay_enabled ?? true,
              transition_ms: global?.transition_ms ?? 500,
            }}
          />
        </CardContent>
      </Card>
    </div>
  )
}