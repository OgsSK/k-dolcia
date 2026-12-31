'use client'

import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'

interface FaqItem {
  question: string
  answer: string
}

interface FaqAccordionProps {
  items: FaqItem[]
}

export function FaqAccordion({ items }: FaqAccordionProps) {
  const [openIdx, setOpenIdx] = useState<number | null>(null)

  return (
    <div className="divide-y divide-cream-300 border-y border-cream-300">
      {items.map((item, idx) => {
        const isOpen = openIdx === idx
        return (
          <div key={idx}>
            <button
              type="button"
              onClick={() => setOpenIdx(isOpen ? null : idx)}
              className="w-full flex items-center justify-between gap-4 py-4 text-left group"
              aria-expanded={isOpen}
            >
              <span className="font-medium text-ink-900 group-hover:text-berry-700 transition-colors">
                {item.question}
              </span>
              <ChevronDown
                className={cn(
                  'h-5 w-5 text-ink-400 shrink-0 transition-transform duration-200',
                  isOpen && 'rotate-180 text-berry-600'
                )}
              />
            </button>
            {isOpen && (
              <div className="pb-5 pr-8 text-sm text-ink-600 leading-relaxed whitespace-pre-line">
                {item.answer}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}