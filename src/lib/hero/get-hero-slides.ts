// src/lib/hero/get-hero-slides.ts
import 'server-only'
import { cacheTag, cacheLife } from 'next/cache'
import { createPublicClient } from '@/lib/supabase/public'
import type { HeroSlide, HeroGlobalSettings } from './types'

export interface HeroSlidesResult {
  slides: HeroSlide[]
  global: HeroGlobalSettings
}

/**
 * Récupère les slides actifs + les réglages globaux.
 * Cache taggé 'hero' → invalidé par updateTag('hero') dans les actions.
 */
export async function getHeroSlides(): Promise<HeroSlidesResult> {
  'use cache'
  cacheTag('hero')
  cacheLife('hours')

  const supabase = createPublicClient()

  const [{ data: slides }, { data: global }] = await Promise.all([
    supabase
      .from('hero_slides')
      .select(
        'id, media_type, media_url, poster_url, media_alt, eyebrow, title, subtitle, cta_primary_label, cta_primary_href, cta_secondary_label, cta_secondary_href, duration_ms, display_order'
      )
      .eq('is_active', true)
      .order('display_order', { ascending: true }),
    supabase
      .from('hero_settings')
      .select('is_active, autoplay_enabled, transition_ms')
      .eq('id', 1)
      .maybeSingle(),
  ])

  const masterActive = global?.is_active ?? true

  return {
    slides: masterActive
      ? ((slides ?? []) as HeroSlide[])
      : [],
    global: {
      autoplay_enabled: global?.autoplay_enabled ?? true,
      transition_ms: global?.transition_ms ?? 500,
    },
  }
}