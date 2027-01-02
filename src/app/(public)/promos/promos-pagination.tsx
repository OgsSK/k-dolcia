// src/app/(public)/promos/promos-pagination.tsx

'use client'

import { useRouter, usePathname, useSearchParams } from 'next/navigation'
import { ChevronLeft, ChevronRight } from 'lucide-react'

export function PromosPagination({
  page,
  totalPages,
}: {
  page: number
  totalPages: number
}) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const goTo = (p: number) => {
    if (p < 1 || p > totalPages || p === page) return
    const sp = new URLSearchParams(searchParams.toString())
    if (p <= 1) sp.delete('page')
    else sp.set('page', String(p))
    const qs = sp.toString()
    router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: true })
  }

  // Pages affichées sur desktop
  const pages: (number | 'ellipsis')[] = []
  const around = 1
  for (let i = 1; i <= totalPages; i++) {
    if (i === 1 || i === totalPages || Math.abs(i - page) <= around) {
      pages.push(i)
    } else if (pages[pages.length - 1] !== 'ellipsis') {
      pages.push('ellipsis')
    }
  }

  const btnBase =
    'inline-flex items-center justify-center rounded-lg border border-cream-300 text-sm text-ink-700 hover:bg-cream-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors'

  return (
    <>
      {/* ===== Mobile : Préc. · Page X / Y · Suiv. ===== */}
      <nav
        className="mt-8 flex sm:hidden items-center justify-between gap-2"
        aria-label="Pagination"
      >
        <button
          onClick={() => goTo(page - 1)}
          disabled={page <= 1}
          className={`${btnBase} h-11 px-3 gap-1 font-medium`}
          aria-label="Page précédente"
        >
          <ChevronLeft className="h-4 w-4" />
          Préc.
        </button>

        <span className="text-sm text-ink-600 font-medium whitespace-nowrap">
          Page {page} / {totalPages}
        </span>

        <button
          onClick={() => goTo(page + 1)}
          disabled={page >= totalPages}
          className={`${btnBase} h-11 px-3 gap-1 font-medium`}
          aria-label="Page suivante"
        >
          Suiv.
          <ChevronRight className="h-4 w-4" />
        </button>
      </nav>

      {/* ===== Desktop : pagination complète ===== */}
      <nav
        className="mt-10 hidden sm:flex items-center justify-center gap-1 flex-wrap"
        aria-label="Pagination"
      >
        <button
          onClick={() => goTo(page - 1)}
          disabled={page <= 1}
          className={`${btnBase} h-9 px-3`}
          aria-label="Page précédente"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        {pages.map((p, i) =>
          p === 'ellipsis' ? (
            <span key={`e${i}`} className="px-2 text-ink-400 select-none">
              …
            </span>
          ) : (
            <button
              key={p}
              onClick={() => goTo(p)}
              aria-current={p === page ? 'page' : undefined}
              className={
                p === page
                  ? 'h-9 min-w-9 px-3 inline-flex items-center justify-center rounded-lg bg-berry-600 text-white text-sm font-semibold'
                  : `${btnBase} h-9 min-w-9 px-3`
              }
            >
              {p}
            </button>
          )
        )}

        <button
          onClick={() => goTo(page + 1)}
          disabled={page >= totalPages}
          className={`${btnBase} h-9 px-3`}
          aria-label="Page suivante"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </nav>
    </>
  )
}