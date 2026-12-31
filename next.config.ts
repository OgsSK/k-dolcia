import type { NextConfig } from 'next'

const securityHeaders = [
  // Force HTTPS pendant 1 an (inclut sous-domaines)
  {
    key: 'Strict-Transport-Security',
    value: 'max-age=31536000; includeSubDomains',
  },
  // Empêche l'inclusion dans une iframe
  {
    key: 'X-Frame-Options',
    value: 'DENY',
  },
  // Empêche le MIME sniffing
  {
    key: 'X-Content-Type-Options',
    value: 'nosniff',
  },
  // Référant strict (protection contre fuite URL)
  {
    key: 'Referrer-Policy',
    value: 'strict-origin-when-cross-origin',
  },
  // ✅ Autorise la géoloc pour ton propre domaine uniquement (self)
  //    camera/microphone restent totalement interdits
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=(self), interest-cohort=()',
  },
  // CSP basique compatible Next.js (inline styles/scripts nécessaires)
  {
    key: 'Content-Security-Policy',
    value: [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://vercel.live",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob: https://*.supabase.co https://*.supabase.in",
      "font-src 'self' data:",
      "connect-src 'self' https://*.supabase.co https://*.supabase.in https://vitals.vercel-insights.com",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "object-src 'none'",
    ].join('; '),
  },
]

const nextConfig: NextConfig = {
  cacheComponents: true,

  // ✅ Autorise les Server Actions / HMR depuis le LAN en dev
  // (téléphone sur 192.168.x.x qui accède à next dev)
  allowedDevOrigins: [
    '192.168.129.48',
    'localhost',
    '127.0.0.1',
  ],

  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '*.supabase.co',
        pathname: '/storage/v1/object/public/**',
      },
    ],
    formats: ['image/webp'],
  },

  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
      },
    },
  },

  // Headers sécurité sur toutes les routes
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: securityHeaders,
      },
    ]
  },

  // Désactive l'header "X-Powered-By: Next.js"
  poweredByHeader: false,

  // Mode strict React
  reactStrictMode: true,
}

export default nextConfig