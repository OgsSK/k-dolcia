// src/app/manifest.ts
import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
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
        src: '/icon',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
      {
        src: '/apple-icon',
        sizes: '180x180',
        type: 'image/png',
        purpose: 'any',
      },
    ],
    shortcuts: [
      {
        name: 'Mes commandes',
        url: '/compte/commandes',
        description: 'Suivre mes commandes en cours',
      },
      {
        name: 'Parcourir les boutiques',
        url: '/boutiques',
        description: 'Découvrir les pâtissiers près de chez moi',
      },
    ],
  }
}