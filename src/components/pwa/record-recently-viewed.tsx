'use client'

import { useEffect } from 'react'
import { pushRecent, thumbUrl } from '@/lib/recently-viewed'

interface Props {
  slug: string
  name: string
  price: number
  storeName: string | null
  image: string | null
}

export function RecordRecentlyViewed({ slug, name, price, storeName, image }: Props) {
  useEffect(() => {
    const thumb = image ? thumbUrl(image) : null
    pushRecent({ slug, name, price, storeName, thumb })
    // Précharge la miniature pour qu'elle soit disponible hors ligne
    if (thumb) fetch(thumb).catch(() => {})
    // Garde la fiche complète consultable hors ligne
    navigator.serviceWorker?.controller?.postMessage({
      type: 'cache-page',
      path: `/produits/${slug}`,
    })
  }, [slug, name, price, storeName, image])

  return null
}
