'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Store, Truck, Loader2, Save } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Alert } from '@/components/ui/alert'
import { updateStoreDeliveryOptionsAction } from '@/actions/store'

interface StoreDeliveryOptionsFormProps {
  initialDelivery: boolean
  initialPickup: boolean
}

export function StoreDeliveryOptionsForm({
  initialDelivery,
  initialPickup,
}: StoreDeliveryOptionsFormProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [delivery, setDelivery] = useState(initialDelivery)
  const [pickup, setPickup] = useState(initialPickup)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  function handleSave() {
    setError(null)
    setSuccess(false)
    startTransition(async () => {
      const res = await updateStoreDeliveryOptionsAction({
        accepts_delivery: delivery,
        accepts_pickup: pickup,
      })
      if (res && 'error' in res) setError(res.error)
      else {
        setSuccess(true)
        router.refresh()
        setTimeout(() => setSuccess(false), 2500)
      }
    })
  }

  return (
    <div className="space-y-4">
      {error && <Alert variant="danger">{error}</Alert>}
      {success && <Alert variant="success">Options enregistrées</Alert>}

      <div className="space-y-2">
        <label
          className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
            pickup
              ? 'border-berry-400 bg-berry-50'
              : 'border-cream-300 bg-white'
          }`}
        >
          <input
            type="checkbox"
            checked={pickup}
            onChange={(e) => setPickup(e.target.checked)}
            className="mt-1 h-4 w-4 accent-berry-600"
          />
          <div>
            <p className="font-medium text-ink-900 flex items-center gap-2">
              <Store className="h-4 w-4" /> Retrait en boutique
            </p>
            <p className="text-sm text-ink-500">
              Les clients viennent récupérer leur commande chez vous.
            </p>
          </div>
        </label>

        <label
          className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
            delivery
              ? 'border-berry-400 bg-berry-50'
              : 'border-cream-300 bg-white'
          }`}
        >
          <input
            type="checkbox"
            checked={delivery}
            onChange={(e) => setDelivery(e.target.checked)}
            className="mt-1 h-4 w-4 accent-berry-600"
          />
          <div>
            <p className="font-medium text-ink-900 flex items-center gap-2">
              <Truck className="h-4 w-4" /> Livraison
            </p>
            <p className="text-sm text-ink-500">
              Vous livrez le client dans les zones que vous définissez
              ci-dessous.
            </p>
          </div>
        </label>
      </div>

      <Button onClick={handleSave} disabled={isPending}>
        {isPending ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" /> Enregistrement...
          </>
        ) : (
          <>
            <Save className="h-4 w-4" /> Enregistrer
          </>
        )}
      </Button>
    </div>
  )
}