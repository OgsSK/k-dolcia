'use client'

import { useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Eye, EyeOff, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  adminHideProductAction,
  adminShowProductAction,
} from '@/actions/admin-products'

interface Props {
  productId: string
  isActive: boolean
}

export function AdminProductActions({ productId, isActive }: Props) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  function handleToggle() {
    startTransition(async () => {
      if (isActive) {
        await adminHideProductAction(productId)
      } else {
        await adminShowProductAction(productId)
      }
      router.refresh()
    })
  }

  return (
    <Button
      size="sm"
      variant="outline"
      onClick={handleToggle}
      disabled={isPending}
      className={
        isActive
          ? 'text-danger-600 border-danger-200 hover:bg-danger-50'
          : ''
      }
    >
      {isPending ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : isActive ? (
        <EyeOff className="h-4 w-4" />
      ) : (
        <Eye className="h-4 w-4" />
      )}
      {isActive ? 'Masquer' : 'Afficher'}
    </Button>
  )
}