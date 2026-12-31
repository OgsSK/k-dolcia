'use client'

import { useState } from 'react'
import { Loader2, Navigation } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { reverseGeocodeAction, type GeoResult } from '@/actions/geocoding'

interface Props {
  onResolved: (res: GeoResult) => void
  className?: string
}

export function GeolocationButton({ onResolved, className }: Props) {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleClick() {
    setError(null)
    if (!('geolocation' in navigator)) {
      setError('Géolocalisation non disponible sur cet appareil')
      return
    }
    setPending(true)
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const res = await reverseGeocodeAction({
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
          })
          if ('result' in res) {
            onResolved(res.result)
          } else {
            onResolved({
              label: `${pos.coords.latitude.toFixed(5)}, ${pos.coords.longitude.toFixed(5)}`,
              latitude: pos.coords.latitude,
              longitude: pos.coords.longitude,
              placeId: null,
            })
          }
        } finally {
          setPending(false)
        }
      },
      (err) => {
        setPending(false)
        if (err.code === err.PERMISSION_DENIED) {
          setError('Autorisation refusée')
        } else if (err.code === err.POSITION_UNAVAILABLE) {
          setError('Position indisponible')
        } else {
          setError('Délai dépassé')
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    )
  }

  return (
    <div className={className}>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={handleClick}
        disabled={pending}
      >
        {pending ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <Navigation className="h-3.5 w-3.5" />
        )}
        Utiliser ma position actuelle
      </Button>
      {error && <p className="text-xs text-danger-600 mt-1">{error}</p>}
    </div>
  )
}