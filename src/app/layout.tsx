import type { Metadata, Viewport } from 'next'
import { Fraunces, Inter } from 'next/font/google'
import './globals.css'
import { ServiceWorkerRegister } from '@/components/pwa/service-worker-register'
import { InstallPrompt } from '@/components/pwa/install-prompt'

const fraunces = Fraunces({
  subsets: ['latin'],
  variable: '--font-fraunces',
  display: 'swap',
  axes: ['SOFT', 'WONK', 'opsz'],
})

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
})

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ?? 'https://kdolcia.com'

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
  openGraph: {
    type: 'website',
    locale: 'fr_ML',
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
  },
  appleWebApp: {
    capable: true,
    title: "K'Dolcia",
    statusBarStyle: 'default',
  },
}

export const viewport: Viewport = {
  themeColor: '#7C1D48',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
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
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
      </head>
      <body className="antialiased" suppressHydrationWarning>
        {children}
        <ServiceWorkerRegister />
        <InstallPrompt />
      </body>
    </html>
  )
}