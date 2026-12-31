// src/components/products/product-options-selector.tsx

'use client'

import { CheckCircle2, Circle } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

export interface ProductOption {
  id: string
  name: string
  price_delta: number
  is_default: boolean
  is_active: boolean
  display_order: number
  image_url?: string | null
}

export interface ProductOptionGroup {
  id: string
  name: string
  selection_type: 'single' | 'multiple'
  is_required: boolean
  display_order: number
  image_url?: string | null
  options: ProductOption[]
}

interface Props {
  groups: ProductOptionGroup[]
  selected: Record<string, string[]>
  onToggle: (groupId: string, optionId: string) => void
}

export function ProductOptionsSelector({ groups, selected, onToggle }: Props) {
  if (!groups || groups.length === 0) return null

  return (
    <div className="space-y-5">
      {groups.map((group) => {
        const activeOptions = group.options
          .filter((o) => o.is_active)
          .sort((a, b) => a.display_order - b.display_order)
        const chosen = selected[group.id] ?? []

        return (
          <div key={group.id} className="space-y-2.5">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm font-semibold text-ink-900">
                {group.name}
              </span>
              {group.is_required && (
                <Badge variant="warning" className="text-[10px]">
                  Obligatoire
                </Badge>
              )}
              <span className="text-xs text-ink-400">
                {group.selection_type === 'single'
                  ? '— Choisissez une option'
                  : '— Plusieurs choix possibles'}
              </span>
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              {activeOptions.map((opt) => {
                const isSelected = chosen.includes(opt.id)
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onToggle(group.id, opt.id)}
                    className={cn(
                      'flex items-center justify-between gap-3 rounded-lg border px-3 py-2.5 text-left transition-colors',
                      isSelected
                        ? 'border-berry-500 bg-berry-50 text-ink-900'
                        : 'border-cream-300 bg-white text-ink-700 hover:border-berry-300 hover:bg-cream-50'
                    )}
                    aria-pressed={isSelected}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      {opt.image_url ? (
                        <span
                          className={cn(
                            'h-8 w-8 rounded-md overflow-hidden border shrink-0',
                            isSelected
                              ? 'border-berry-500'
                              : 'border-cream-300'
                          )}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={opt.image_url}
                            alt={opt.name}
                            className="h-full w-full object-cover"
                          />
                        </span>
                      ) : isSelected ? (
                        <CheckCircle2 className="h-4 w-4 text-berry-600 shrink-0" />
                      ) : (
                        <Circle className="h-4 w-4 text-ink-300 shrink-0" />
                      )}
                      <span className="text-sm font-medium truncate">
                        {opt.name}
                      </span>
                    </span>
                    {opt.price_delta > 0 && (
                      <span className="text-xs font-semibold text-berry-700 tabular-nums shrink-0">
                        +{opt.price_delta.toLocaleString('fr-FR')} F
                      </span>
                    )}
                  </button>
                )
              })}
            </div>
          </div>
        )
      })}
    </div>
  )
}