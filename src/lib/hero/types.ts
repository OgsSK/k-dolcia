// src/lib/hero/types.ts

export interface HeroSlide {
  id: string
  media_type: 'image' | 'video'
  media_url: string
  poster_url: string | null
  media_alt: string | null
  eyebrow: string | null
  title: string
  subtitle: string | null
  cta_primary_label: string | null
  cta_primary_href: string | null
  cta_secondary_label: string | null
  cta_secondary_href: string | null
  duration_ms: number
  display_order: number
}

export interface HeroGlobalSettings {
  autoplay_enabled: boolean
  transition_ms: number
}