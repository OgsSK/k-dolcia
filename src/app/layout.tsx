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
    // ✅ 'default' : iOS réserve la hauteur de la barre de statut.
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
  // ✅ viewportFit SUPPRIMÉ (était 'cover') :
  //    sans lui, iOS ne dessine pas la page sous la barre de statut,
  //    donc le "liquid glass scroll-edge blur" ne s'applique plus.
  //    C'est LA correction principale du flou en haut.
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