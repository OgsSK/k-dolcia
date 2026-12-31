import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "K'Dolcia — La marketplace du sucré au Mali",
    short_name: "K'Dolcia",
    description:
      'Découvrez et commandez les meilleures douceurs auprès de vendeurs indépendants et professionnels au Mali.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#FDFBF7',
    theme_color: '#7C1D48',
    lang: 'fr',
    categories: ['food', 'shopping', 'lifestyle'],
    icons: [
      {
        src: '/icon',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/apple-icon',
        sizes: '180x180',
        type: 'image/png',
        purpose: 'any',
      },
    ],
  }
}