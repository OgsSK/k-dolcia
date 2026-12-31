// src/lib/categories/themes.ts
import {
  Cake,
  Candy,
  ChefHat,
  Cherry,
  Cookie,
  Croissant,
  Gift,
  IceCream,
  Palette,
  Snowflake,
  Soup,
  Wheat,
  Wine,
  type LucideIcon,
} from 'lucide-react'

export type CategoryTheme = {
  icon: LucideIcon
  gradient: string
  iconColor: string
  hoverBorder: string
  heroGradient: string
  accentText: string
}

export const CATEGORY_THEMES: Record<string, CategoryTheme> = {
  'crepes-preparations': {
    icon: ChefHat,
    gradient: 'from-amber-50 via-orange-50 to-amber-100',
    iconColor: 'text-amber-700',
    hoverBorder: 'hover:border-amber-300',
    heroGradient: 'from-amber-50 via-orange-50/60 to-cream-50',
    accentText: 'text-amber-700',
  },
  'desserts-verrines': {
    icon: IceCream,
    gradient: 'from-rose-50 via-pink-50 to-rose-100',
    iconColor: 'text-rose-700',
    hoverBorder: 'hover:border-rose-300',
    heroGradient: 'from-rose-50 via-pink-50/60 to-cream-50',
    accentText: 'text-rose-700',
  },
  'cookies-biscuits': {
    icon: Cookie,
    gradient: 'from-stone-50 via-amber-50 to-stone-100',
    iconColor: 'text-stone-700',
    hoverBorder: 'hover:border-stone-400',
    heroGradient: 'from-stone-50 via-amber-50/60 to-cream-50',
    accentText: 'text-stone-700',
  },
  'gateaux-patisseries': {
    icon: Cake,
    gradient: 'from-berry-50 via-rose-50 to-berry-100',
    iconColor: 'text-berry-700',
    hoverBorder: 'hover:border-berry-300',
    heroGradient: 'from-berry-50 via-rose-50/60 to-cream-50',
    accentText: 'text-berry-700',
  },
  'glaces-produits-glaces': {
    icon: Snowflake,
    gradient: 'from-sky-50 via-cyan-50 to-sky-100',
    iconColor: 'text-sky-700',
    hoverBorder: 'hover:border-sky-300',
    heroGradient: 'from-sky-50 via-cyan-50/60 to-cream-50',
    accentText: 'text-sky-700',
  },
  'beignets-fritures-sucrees': {
    icon: Croissant,
    gradient: 'from-orange-50 via-amber-50 to-orange-100',
    iconColor: 'text-orange-700',
    hoverBorder: 'hover:border-orange-300',
    heroGradient: 'from-orange-50 via-amber-50/60 to-cream-50',
    accentText: 'text-orange-700',
  },
  'chocolats-confiseries': {
    icon: Candy,
    gradient: 'from-stone-100 via-amber-50 to-stone-200',
    iconColor: 'text-stone-800',
    hoverBorder: 'hover:border-stone-500',
    heroGradient: 'from-stone-100 via-amber-50/60 to-cream-50',
    accentText: 'text-stone-800',
  },
  'boissons-sucrees': {
    icon: Wine,
    gradient: 'from-teal-50 via-emerald-50 to-teal-100',
    iconColor: 'text-teal-700',
    hoverBorder: 'hover:border-teal-300',
    heroGradient: 'from-teal-50 via-emerald-50/60 to-cream-50',
    accentText: 'text-teal-700',
  },
  'box-assortiments': {
    icon: Gift,
    gradient: 'from-honey-50 via-yellow-50 to-honey-100',
    iconColor: 'text-honey-700',
    hoverBorder: 'hover:border-honey-300',
    heroGradient: 'from-honey-50 via-yellow-50/60 to-cream-50',
    accentText: 'text-honey-700',
  },
  'commandes-personnalisees': {
    icon: Palette,
    gradient: 'from-purple-50 via-fuchsia-50 to-purple-100',
    iconColor: 'text-purple-700',
    hoverBorder: 'hover:border-purple-300',
    heroGradient: 'from-purple-50 via-fuchsia-50/60 to-cream-50',
    accentText: 'text-purple-700',
  },

  // ── Nouvelles catégories ajoutées au seed ──────────────────────────────
  'viennoiseries': {
    icon: Wheat,
    gradient: 'from-yellow-50 via-amber-50 to-orange-100',
    iconColor: 'text-amber-700',
    hoverBorder: 'hover:border-amber-300',
    heroGradient: 'from-yellow-50 via-amber-50/60 to-cream-50',
    accentText: 'text-amber-700',
  },
  'tartes-tourtes': {
    icon: Cherry,
    gradient: 'from-red-50 via-rose-50 to-pink-100',
    iconColor: 'text-rose-700',
    hoverBorder: 'hover:border-rose-300',
    heroGradient: 'from-red-50 via-rose-50/60 to-cream-50',
    accentText: 'text-rose-700',
  },
  'specialites-maliennes': {
    icon: Soup,
    gradient: 'from-emerald-50 via-green-50 to-teal-100',
    iconColor: 'text-emerald-700',
    hoverBorder: 'hover:border-emerald-300',
    heroGradient: 'from-emerald-50 via-green-50/60 to-cream-50',
    accentText: 'text-emerald-700',
  },
}

export const FALLBACK_THEME: CategoryTheme = {
  icon: Cake,
  gradient: 'from-cream-100 to-cream-200',
  iconColor: 'text-ink-700',
  hoverBorder: 'hover:border-berry-300',
  heroGradient: 'from-cream-100 via-cream-50 to-cream-50',
  accentText: 'text-berry-700',
}

export function getCategoryTheme(slug: string): CategoryTheme {
  return CATEGORY_THEMES[slug] ?? FALLBACK_THEME
}