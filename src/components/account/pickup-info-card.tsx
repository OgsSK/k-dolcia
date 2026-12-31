'use client'

import { useState } from 'react'
import {
  MapPin,
  Phone,
  MessageCircle,
  Copy,
  Check,
  Navigation,
  Store as StoreIcon,
  PackageCheck,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils'

export interface PickupStoreInfo {
  name: string
  phone: string | null
  whatsapp_phone: string | null
  address_text: string | null
  city: string | null
  district: string | null
  landmark: string | null
}

interface Props {
  orderNumber: string
  status: string
  store: PickupStoreInfo
}

const FINISHED_STATUSES = [
  'completed',
  'cancelled',
  'refused',
  'refunded',
]

export function PickupInfoCard({ orderNumber, status, store }: Props) {
  const [copied, setCopied] = useState(false)

  const isReady = status === 'ready_for_pickup'
  const isFinished = FINISHED_STATUSES.includes(status)

  // Adresse lisible
  const addressParts = [
    store.address_text,
    store.district,
    store.city,
  ].filter(Boolean)
  const addressLine = addressParts.join(', ')

  // Requête carte : adresse + nom boutique + repère
  const mapQuery = [
    addressLine,
    store.name,
    store.landmark,
  ]
    .filter(Boolean)
    .join(' ')

  const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    mapQuery || store.name
  )}`
  const wazeUrl = `https://waze.com/ul?q=${encodeURIComponent(
    mapQuery || store.name
  )}&navigate=yes`

  // Téléphone / WhatsApp
  const phoneClean = store.phone?.replace(/\s+/g, '') ?? null
  const waNumber = (store.whatsapp_phone || store.phone || '').replace(
    /\D/g,
    ''
  )
  const waUrl = waNumber ? `https://wa.me/${waNumber}` : null

  const copyPayload = [
    store.name,
    addressLine,
    store.landmark ? `Repère : ${store.landmark}` : null,
    store.phone ? `Tél : ${store.phone}` : null,
  ]
    .filter(Boolean)
    .join('\n')

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(copyPayload)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // clipboard indisponible (iOS private mode, etc.)
    }
  }

  return (
    <Card
      className={cn(
        isReady && 'border-success-500/60 ring-1 ring-success-500/20'
      )}
    >
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          {isReady ? (
            <PackageCheck className="h-4 w-4 text-success-600" />
          ) : (
            <StoreIcon className="h-4 w-4 text-berry-600" />
          )}
          {isReady ? 'Commande prête au retrait' : 'Retrait en boutique'}
        </CardTitle>
        {isReady && (
          <p className="text-xs text-ink-500 mt-1">
            Présentez le numéro{' '}
            <strong className="text-ink-900">{orderNumber}</strong> à la
            boutique pour récupérer votre commande.
          </p>
        )}
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Bloc adresse */}
        <div className="rounded-lg border border-cream-300 bg-cream-50 p-3 space-y-1.5">
          <p className="text-sm font-medium text-ink-900 flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-berry-600 shrink-0" />
            À récupérer chez {store.name}
          </p>

          {addressLine && (
            <p className="text-sm text-ink-700 pl-5">{addressLine}</p>
          )}

          {store.landmark && (
            <p className="text-xs text-ink-500 pl-5">
              Repère : <span className="text-ink-700">{store.landmark}</span>
            </p>
          )}

          {!addressLine && !store.landmark && (
            <p className="text-xs text-ink-400 pl-5">
              Adresse non renseignée — contactez la boutique pour les
              indications.
            </p>
          )}

          {store.phone && (
            <a
              href={`tel:${phoneClean}`}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-berry-600 hover:underline pl-5 pt-1"
            >
              <Phone className="h-3.5 w-3.5" />
              {store.phone}
            </a>
          )}
        </div>

        {/* Boutons d'action */}
        <div className="grid gap-2 sm:grid-cols-2">
          <a
            href={googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(
              'inline-flex items-center justify-center gap-2 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors border',
              isReady
                ? 'bg-berry-600 text-white border-berry-600 hover:bg-berry-700'
                : 'bg-white text-ink-700 border-cream-300 hover:border-berry-300 hover:text-berry-600'
            )}
          >
            <Navigation className="h-4 w-4" />
            Itinéraire Google Maps
          </a>

          <a
            href={wazeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-cream-300 bg-white px-3.5 py-2.5 text-sm font-medium text-ink-700 hover:border-berry-300 hover:text-berry-600 transition-colors"
          >
            <Navigation className="h-4 w-4" />
            Ouvrir dans Waze
          </a>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleCopy}
            className="justify-center"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-success-600" />
                Adresse copiée
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                Copier l&apos;adresse
              </>
            )}
          </Button>

          {waUrl && (
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-cream-300 bg-white px-3.5 py-2.5 text-sm font-medium text-ink-700 hover:border-success-500 hover:text-success-700 transition-colors"
            >
              <MessageCircle className="h-4 w-4" />
              WhatsApp boutique
            </a>
          )}
        </div>

        {/* Note selon état */}
        {!isReady && !isFinished && (
          <p className="text-xs text-ink-500">
            La boutique vous préviendra dès que votre commande sera prête. Vous
            pouvez déjà repérer l&apos;itinéraire.
          </p>
        )}
      </CardContent>
    </Card>
  )
}