'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Alert } from '@/components/ui/alert'
import { deleteProduct } from '@/actions/products'

export function ProductDeleteButton({ productId }: { productId: string }) {
  const router = useRouter()
  const [confirming, setConfirming] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  function handleDelete() {
    setError(null)
    startTransition(async () => {
      const res = await deleteProduct(productId)
      if (res && 'error' in res) {
        setError(res.error)
      } else {
        router.push('/vendeur/produits')
        router.refresh()
      }
    })
  }

  if (error) return <Alert variant="danger">{error}</Alert>

  if (!confirming) {
    return (
      <Button
        variant="ghost"
        size="sm"
        onClick={() => setConfirming(true)}
        className="text-red-600 hover:text-red-700 hover:bg-red-50"
      >
        <Trash2 className="h-4 w-4" />
        Supprimer
      </Button>
    )
  }

  return (
    <div className="flex items-center gap-2">
      <span className="text-xs text-gray-600">Confirmer ?</span>
      <Button
        variant="danger"
        size="sm"
        onClick={handleDelete}
        disabled={isPending}
      >
        {isPending ? '...' : 'Oui, supprimer'}
      </Button>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => setConfirming(false)}
        disabled={isPending}
      >
        Annuler
      </Button>
    </div>
  )
}