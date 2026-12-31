import Link from 'next/link'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'

interface PaginationProps {
  currentPage: number
  totalPages: number
  basePath: string
  query?: Record<string, string | undefined>
}

export function Pagination({
  currentPage,
  totalPages,
  basePath,
  query = {},
}: PaginationProps) {
  if (totalPages <= 1) return null

  function href(page: number) {
    const params = new URLSearchParams()
    Object.entries(query).forEach(([k, v]) => {
      if (v && k !== 'page') params.set(k, v)
    })
    if (page > 1) params.set('page', String(page))
    const qs = params.toString()
    return qs ? `${basePath}?${qs}` : basePath
  }

  const pages = computePages(currentPage, totalPages)

  return (
    <nav
      className="flex items-center justify-center gap-1 mt-8"
      aria-label="Pagination"
    >
      <Link
        href={href(Math.max(1, currentPage - 1))}
        className={cn(
          'inline-flex h-9 w-9 items-center justify-center rounded-md border border-cream-300 bg-white text-ink-700 hover:bg-cream-100 transition-colors',
          currentPage === 1 && 'pointer-events-none opacity-40'
        )}
        aria-label="Précédent"
      >
        <ChevronLeft className="h-4 w-4" />
      </Link>

      {pages.map((p, i) => {
        if (p === '...') {
          return (
            <span key={`ellipsis-${i}`} className="px-2 text-ink-400">
              …
            </span>
          )
        }
        const page = p as number
        const active = page === currentPage
        return (
          <Link
            key={page}
            href={href(page)}
            className={cn(
              'inline-flex h-9 min-w-9 items-center justify-center rounded-md border text-sm font-medium transition-colors px-2',
              active
                ? 'bg-berry-600 text-white border-berry-600'
                : 'bg-white text-ink-700 border-cream-300 hover:bg-cream-100'
            )}
            aria-current={active ? 'page' : undefined}
          >
            {page}
          </Link>
        )
      })}

      <Link
        href={href(Math.min(totalPages, currentPage + 1))}
        className={cn(
          'inline-flex h-9 w-9 items-center justify-center rounded-md border border-cream-300 bg-white text-ink-700 hover:bg-cream-100 transition-colors',
          currentPage === totalPages && 'pointer-events-none opacity-40'
        )}
        aria-label="Suivant"
      >
        <ChevronRight className="h-4 w-4" />
      </Link>
    </nav>
  )
}

function computePages(current: number, total: number): (number | '...')[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1)
  if (current <= 4) return [1, 2, 3, 4, 5, '...', total]
  if (current >= total - 3)
    return [1, '...', total - 4, total - 3, total - 2, total - 1, total]
  return [1, '...', current - 1, current, current + 1, '...', total]
}