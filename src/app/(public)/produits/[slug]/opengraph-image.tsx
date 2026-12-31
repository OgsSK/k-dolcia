// src/app/(public)/produits/[slug]/opengraph-image.tsx
import { ImageResponse } from 'next/og'
import { createPublicClient } from '@/lib/supabase/public'

export const alt = "Produit K'Dolcia"
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'
// ✅ Pas de `export const instant = false` ici :
// les routes opengraph-image ne supportent pas cette option dans Next 16.5.3.

export default async function ProductOGImage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const supabase = createPublicClient()

  const { data: product } = await supabase
    .from('products')
    .select(
      `
      name, base_price,
      product_images ( url, is_primary, display_order ),
      stores ( name )
    `
    )
    .eq('slug', slug)
    .eq('is_active', true)
    .eq('moderation_status', 'approved')
    .maybeSingle()

  // Fallback si produit introuvable
  if (!product) {
    return new ImageResponse(
      (
        <div
          style={{
            width: '100%',
            height: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: '#7C1D48',
            color: 'white',
            fontSize: 120,
            fontWeight: 700,
          }}
        >
          K&apos;Dolcia
        </div>
      ),
      { ...size }
    )
  }

  const imgs = (product as any).product_images ?? []
  const primaryUrl =
    imgs.find((i: any) => i.is_primary)?.url ??
    [...imgs].sort(
      (a: any, b: any) => a.display_order - b.display_order
    )[0]?.url ??
    null

  // Convertir l'image en base64 (Satori n'accepte pas les URLs distantes)
  let imageDataUrl: string | null = null
  if (primaryUrl) {
    try {
      const res = await fetch(primaryUrl)
      if (res.ok) {
        const ct = res.headers.get('content-type') ?? 'image/jpeg'
        const buffer = await res.arrayBuffer()
        const base64 = Buffer.from(buffer).toString('base64')
        imageDataUrl = `data:${ct};base64,${base64}`
      }
    } catch {
      // silencieux : fallback sans image
    }
  }

  const storeName = (product as any).stores?.name ?? "K'Dolcia"
  const price = Number(product.base_price).toLocaleString('fr-FR')

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          background: '#FDFBF7',
        }}
      >
        {/* Image produit à gauche */}
        <div
          style={{
            width: 630,
            height: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: '#7C1D48',
            overflow: 'hidden',
          }}
        >
          {imageDataUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={imageDataUrl}
              alt=""
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
              }}
            />
          ) : (
            <div
              style={{
                display: 'flex',
                color: 'white',
                fontSize: 180,
                fontWeight: 700,
                letterSpacing: '-0.03em',
              }}
            >
              K<span style={{ color: '#D4A574' }}>.</span>
            </div>
          )}
        </div>

        {/* Texte à droite */}
        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            padding: 60,
          }}
        >
          <div
            style={{
              display: 'flex',
              fontSize: 28,
              color: '#7C1D48',
              fontWeight: 600,
            }}
          >
            {storeName}
          </div>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 16,
            }}
          >
            <div
              style={{
                fontSize: 56,
                fontWeight: 700,
                color: '#3B1E0E',
                lineHeight: 1.1,
                letterSpacing: '-0.02em',
              }}
            >
              {product.name}
            </div>
            <div
              style={{
                display: 'flex',
                fontSize: 44,
                fontWeight: 700,
                color: '#7C1D48',
              }}
            >
              {price} FCFA
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              fontSize: 22,
              color: '#9B8B7E',
            }}
          >
            K&apos;Dolcia — Le sucré livré près de chez vous
          </div>
        </div>
      </div>
    ),
    { ...size }
  )
}