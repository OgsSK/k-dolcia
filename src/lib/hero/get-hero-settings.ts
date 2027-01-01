// src/lib/hero/get-hero-settings.ts
import 'server-only'
import { cacheTag, cacheLife } from 'next/cache'
import { createPublicClient } from '@/lib/supabase/public'

export interface HeroSettings {
  image_url: string | null
  image_alt: string | null
  eyebrow: string
  title: string
  subtitle: string | null
  cta_primary_label: string | null
  cta_primary_href: string | null
  cta_secondary_label: string | null
  cta_secondary_href: string | null
  is_active: boolean
}

export const DEFAULT_HERO_SETTINGS: HeroSettings = {
  image_url: null,
  image_alt: null,
  eyebrow: 'La marketplace du sucré au Mali',
  title: 'Le sucré,\nlivré près de chez vous.',
  subtitle:
    'Découvrez les créations des pâtissiers indépendants et professionnels de Bamako. Commandez, savourez, recommencez.',
  cta_primary_label: 'Explorer les catégories',
  cta_primary_href: '/categories',
  cta_secondary_label: 'Devenir vendeur',
  cta_secondary_href: '/vendeur/inscription',
  is_active: true,
}

export async function getHeroSettings(): Promise<HeroSettings> {
  'use cache'
  cacheTag('hero')
  cacheLife('hours')

  const supabase = createPublicClient()
  const { data, error } = await supabase
    .from('hero_settings')
    .select(
      'image_url, image_alt, eyebrow, title, subtitle, cta_primary_label, cta_primary_href, cta_secondary_label, cta_secondary_href, is_active'
    )
    .eq('id', 1)
    .maybeSingle()

  if (error || !data || !data.is_active) {
    return DEFAULT_HERO_SETTINGS
  }

  return {
    image_url: data.image_url ?? null,
    image_alt: data.image_alt ?? null,
    eyebrow: data.eyebrow ?? DEFAULT_HERO_SETTINGS.eyebrow,
    title: data.title ?? DEFAULT_HERO_SETTINGS.title,
    subtitle: data.subtitle ?? DEFAULT_HERO_SETTINGS.subtitle,
    cta_primary_label:
      data.cta_primary_label ?? DEFAULT_HERO_SETTINGS.cta_primary_label,
    cta_primary_href:
      data.cta_primary_href ?? DEFAULT_HERO_SETTINGS.cta_primary_href,
    cta_secondary_label:
      data.cta_secondary_label ?? DEFAULT_HERO_SETTINGS.cta_secondary_label,
    cta_secondary_href:
      data.cta_secondary_href ?? DEFAULT_HERO_SETTINGS.cta_secondary_href,
    is_active: data.is_active,
  }
}