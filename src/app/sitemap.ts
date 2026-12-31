// src/app/sitemap.ts
import type { MetadataRoute } from 'next'
import { createPublicClient } from '@/lib/supabase/public'

// ✅ Pas de `export const instant = false` ici :
// les routes sitemap/robots/og-image ne supportent pas cette option en Next 16.5.3

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ?? 'https://kdolcia.actoos.com'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const supabase = createPublicClient()

  const [categoriesRes, productsRes, storesRes] = await Promise.all([
    supabase.from('product_categories').select('slug').eq('is_active', true),
    supabase
      .from('products')
      .select('slug, updated_at')
      .eq('is_active', true)
      .eq('moderation_status', 'approved'),
    supabase
      .from('stores')
      .select('slug, updated_at')
      .eq('is_active', true)
      .eq('moderation_status', 'approved'),
  ])

  const now = new Date()

  const staticPages: MetadataRoute.Sitemap = [
    { url: siteUrl, lastModified: now, changeFrequency: 'daily', priority: 1 },
    {
      url: `${siteUrl}/categories`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${siteUrl}/boutiques`,
      lastModified: now,
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${siteUrl}/recherche`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.5,
    },
    {
      url: `${siteUrl}/vendeur/inscription`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.7,
    },
  ]

  const categories: MetadataRoute.Sitemap = (categoriesRes.data ?? []).map(
    (c: any) => ({
      url: `${siteUrl}/categories/${c.slug}`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.8,
    })
  )

  const products: MetadataRoute.Sitemap = (productsRes.data ?? []).map(
    (p: any) => ({
      url: `${siteUrl}/produits/${p.slug}`,
      lastModified: p.updated_at ? new Date(p.updated_at) : now,
      changeFrequency: 'weekly',
      priority: 0.7,
    })
  )

  const stores: MetadataRoute.Sitemap = (storesRes.data ?? []).map(
    (s: any) => ({
      url: `${siteUrl}/boutiques/${s.slug}`,
      lastModified: s.updated_at ? new Date(s.updated_at) : now,
      changeFrequency: 'weekly',
      priority: 0.7,
    })
  )

  return [...staticPages, ...categories, ...products, ...stores]
}