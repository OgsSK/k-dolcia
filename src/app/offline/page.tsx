import type { Metadata } from 'next'
import { WifiOff } from 'lucide-react'
import { OfflineRecentList } from '@/components/pwa/offline-recent-list'

export const metadata: Metadata = {
  title: 'Hors ligne',
}

export default function OfflinePage() {
  return (
    <div className="min-h-screen flex items-start sm:items-center justify-center px-4 py-12 bg-cream-50">
      <div className="text-center max-w-md w-full flex flex-col items-center">
        <div className="h-16 w-16 rounded-full bg-cream-200 mx-auto flex items-center justify-center mb-4">
          <WifiOff className="h-7 w-7 text-ink-400" />
        </div>
        <h1 className="font-serif text-2xl font-semibold text-ink-900">
          Vous êtes hors ligne
        </h1>
        <p className="text-sm text-ink-500 mt-3">
          Vérifiez votre connexion internet puis réessayez.
        </p>
        <a
          href="/"
          className="inline-block mt-6 text-sm font-medium text-berry-600 hover:underline"
          data-testid="offline-retry-link"
        >
          Réessayer
        </a>
        <OfflineRecentList />
      </div>
    </div>
  )
}
