'use client'

import { usePathname } from 'next/navigation'
import { PageLoading } from '@/components/ui/page-loading'
import { SellerBottomNav } from '@/components/seller/seller-bottom-nav'
import { ChromeFallback } from './chrome-snapshot'

// Pendant le chargement d'un espace connecté : on garde l'en-tête et la navigation visibles
export function ProtectedFallback() {
  const pathname = usePathname() ?? ''
  if (pathname.startsWith('/admin')) return <PageLoading />
  if (pathname.startsWith('/vendeur')) {
    return (
      <>
        <PageLoading />
        {!pathname.startsWith('/vendeur/inscription') && <SellerBottomNav />}
      </>
    )
  }
  return (
    <div className="flex min-h-screen flex-col bg-cream-50 pb-20 md:pb-0">
      <ChromeFallback />
      <main className="flex-1">
        <PageLoading />
      </main>
    </div>
  )
}
