// src/components/seller/order-back-button.tsx

'use client'

import { useRouter } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'

interface OrderBackButtonProps {
  fallbackHref?: string
  label?: string
}

export function OrderBackButton({
  fallbackHref = '/vendeur/commandes',
  label = 'Retour',
}: OrderBackButtonProps) {
  const router = useRouter()

  function handleClick(e: React.MouseEvent) {
    e.preventDefault()
    if (typeof window !== 'undefined' && window.history.length > 1) {
      router.back()
    } else {
      router.push(fallbackHref)
    }
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      className="inline-flex items-center gap-1 text-sm text-berry-600 hover:underline"
    >
      <ArrowLeft className="h-4 w-4" />
      {label}
    </button>
  )
}