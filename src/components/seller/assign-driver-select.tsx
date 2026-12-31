// src/components/seller/assign-driver-select.tsx

'use client'

import { useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Truck, Loader2 } from 'lucide-react'
import { assignDriverToOrderAction } from '@/actions/driver-assign'

interface Driver {
  id: string
  full_name: string | null
  phone: string | null
}

interface Props {
  orderId: string
  currentDriverId: string | null
  drivers: Driver[]
}

export function AssignDriverSelect({
  orderId,
  currentDriverId,
  drivers,
}: Props) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  function onChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const value = e.target.value || null
    startTransition(async () => {
      const res = await assignDriverToOrderAction({
        orderId,
        driverId: value,
      })
      if (res && 'error' in res) {
        alert(res.error)
        return
      }
      router.refresh()
    })
  }

  return (
    <div className="flex items-center gap-2">
      <Truck className="h-4 w-4 text-berry-600 shrink-0" />
      <select
        value={currentDriverId ?? ''}
        onChange={onChange}
        disabled={isPending}
        className="rounded-lg border border-cream-300 bg-white px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-berry-500/20"
      >
        <option value="">Non assigné</option>
        {drivers.map((d) => (
          <option key={d.id} value={d.id}>
            {d.full_name || d.phone || 'Livreur'}
          </option>
        ))}
      </select>
      {isPending && <Loader2 className="h-3.5 w-3.5 animate-spin text-ink-400" />}
    </div>
  )
}