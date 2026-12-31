import type { Metadata, Viewport } from 'next'
import { Fraunces, Inter } from 'next/font/google'
import './globals.css'
import { ServiceWorkerRegister } from '@/components/pwa/service-worker-register'
import { InstallPrompt } from '@/components/pwa/install-prompt'
import { NetworkStatus } from '@/components/pwa/network-status'
import { OfflineDataGuard } from '@/components/pwa/offline-data-guard'

const fraunces = Fraunces({
  subsets: ['latin'],
  variable: '--font-fraunces',
  display: 'swap',
})

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
})

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ?? 'https://kdolcia.actoos.com'

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),

  title: {
    default: "K'Dolcia — La marketplace du sucré au Mali",
    template: "%s | K'Dolcia",
  },
  description:
    'Découvrez et commandez les meilleures douceurs auprès de vendeurs indépendants et professionnels au Mali.',
  applicationName: "K'Dolcia",
  keywords: [
    "K'Dolcia",
    'pâtisserie',
    'desserts',
    'gâteaux',
    'Mali',
    'Bamako',
    'marketplace',
    'sucré',
    'cookies',
    'glaces',
  ],
  authors: [{ name: "K'Dolcia" }],

  alternates: {
    canonical: '/',
  },

  openGraph: {
    type: 'website',
    locale: 'fr_FR',
    alternateLocale: ['fr_ML'],
    url: siteUrl,
    siteName: "K'Dolcia",
    title: "K'Dolcia — La marketplace du sucré au Mali",
    description:
      'Découvrez et commandez les meilleures douceurs auprès de vendeurs indépendants et professionnels au Mali.',
  },

  twitter: {
    card: 'summary_large_image',
    title: "K'Dolcia — La marketplace du sucré",
    description:
      'Découvrez et commandez les meilleures douceurs au Mali.',
  },

  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  },

  appleWebApp: {
    capable: true,
    title: "K'Dolcia",
    // ✅ 'default' au lieu de 'black-translucent' :
    //    iOS réserve lui-même la hauteur de la barre de statut (pas de flou
    //    translucide, pas de grand vide blanc au-dessus du header).
    //    env(safe-area-inset-top) vaut alors 0 en standalone → le padding
    //    pt-[env(safe-area-inset-top)] sur header/topbar devient neutre.
    statusBarStyle: 'default',
  },

  formatDetection: {
    telephone: false,
    email: false,
    address: false,
  },
}

export const viewport: Viewport = {
  themeColor: '#7C1D48',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  // ✅ Conservé pour la barre du bas (home indicator) sur iPhone.
  //    Avec statusBarStyle:'default', le haut est géré par iOS.
  viewportFit: 'cover',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="fr"
      className={`${fraunces.variable} ${inter.variable}`}
      suppressHydrationWarning
    >
      <body className="antialiased" suppressHydrationWarning>
        {children}
        <ServiceWorkerRegister />
        <InstallPrompt />
        <NetworkStatus />
        <OfflineDataGuard />
      </body>
    </html>
  )
}