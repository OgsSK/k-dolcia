import type { Metadata } from 'next'
import { Fraunces, Inter } from 'next/font/google'
import './globals.css'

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

export const metadata: Metadata = {
  title: {
    default: "K'Dolcia — La marketplace du sucré au Mali",
    template: "%s | K'Dolcia",
  },
  description:
    'Découvrez et commandez les meilleures douceurs auprès de vendeurs indépendants et professionnels au Mali.',
  applicationName: "K'Dolcia",
  keywords: ["K'Dolcia", 'pâtisserie', 'desserts', 'gâteaux', 'Mali', 'Bamako'],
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
      </body>
    </html>
  )
}