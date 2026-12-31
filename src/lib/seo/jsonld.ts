const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ?? 'https://kdolcia.actoos.com'

export function productJsonLd(product: {
  name: string
  description: string | null
  slug: string | null
  base_price: number
  image_url: string | null
  availability: string
  average_rating?: number
  total_reviews?: number
  store_name?: string | null
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.description ?? undefined,
    image: product.image_url ?? undefined,
    url: product.slug ? `${siteUrl}/produits/${product.slug}` : undefined,
    brand: product.store_name
      ? { '@type': 'Brand', name: product.store_name }
      : undefined,
    offers: {
      '@type': 'Offer',
      price: product.base_price,
      priceCurrency: 'XOF',
      availability:
        product.availability === 'available'
          ? 'https://schema.org/InStock'
          : 'https://schema.org/PreOrder',
      url: product.slug ? `${siteUrl}/produits/${product.slug}` : undefined,
    },
    aggregateRating:
      product.total_reviews && product.total_reviews > 0
        ? {
            '@type': 'AggregateRating',
            ratingValue: product.average_rating ?? 0,
            reviewCount: product.total_reviews,
          }
        : undefined,
  }
}

export function storeJsonLd(store: {
  name: string
  description: string | null
  slug: string
  logo_url: string | null
  cover_url: string | null
  city: string | null
  district: string | null
  phone: string | null
  average_rating?: number
  total_reviews?: number
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    '@id': `${siteUrl}/boutiques/${store.slug}`,
    name: store.name,
    description: store.description ?? undefined,
    image: store.cover_url ?? store.logo_url ?? undefined,
    logo: store.logo_url ?? undefined,
    telephone: store.phone ?? undefined,
    url: `${siteUrl}/boutiques/${store.slug}`,
    address: {
      '@type': 'PostalAddress',
      addressLocality: store.city ?? undefined,
      addressRegion: store.district ?? undefined,
      addressCountry: 'ML',
    },
    aggregateRating:
      store.total_reviews && store.total_reviews > 0
        ? {
            '@type': 'AggregateRating',
            ratingValue: store.average_rating ?? 0,
            reviewCount: store.total_reviews,
          }
        : undefined,
  }
}

export function breadcrumbJsonLd(
  items: { name: string; url: string }[]
) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: item.url.startsWith('http') ? item.url : `${siteUrl}${item.url}`,
    })),
  }
}