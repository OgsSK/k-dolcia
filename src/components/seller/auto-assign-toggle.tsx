'use client'

import { useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Zap } from 'lucide-react'
import { toggleAutoAssignDriversAction } from '@/actions/driver-assign'

interface Props {
  enabled: boolean
}

export function AutoAssignToggle({ enabled }: Props) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  function toggle() {
    startTransition(async () => {
      const res = await toggleAutoAssignDriversAction({
        enabled: !enabled,
      })
      if (res && 'error' in res) {
        alert(res.error)
        return
      }
      router.refresh()
    })
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={isPending}
      className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm transition-colors ${
        enabled
          ? 'border-berry-300 bg-berry-50 text-berry-700'
          : 'border-cream-300 bg-white text-ink-600 hover:border-berry-200'
      } ${isPending ? 'opacity-60' : ''}`}
    >
      <Zap
        className={`h-4 w-4 ${
          enabled ? 'text-berry-600' : 'text-ink-400'
        }`}
      />
      <span className="font-medium">
        Auto-assignation : {enabled ? 'activée' : 'désactivée'}
      </span>
    </button>
  )
}