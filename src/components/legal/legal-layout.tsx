import Link from 'next/link'

interface TocItem {
  id: string
  label: string
}

interface LegalLayoutProps {
  title: string
  lastUpdated: string
  toc?: TocItem[]
  children: React.ReactNode
}

export function LegalLayout({
  title,
  lastUpdated,
  toc,
  children,
}: LegalLayoutProps) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 lg:px-8 lg:py-14">
      {/* Breadcrumb */}
      <nav className="mb-6 text-sm text-ink-500" aria-label="Fil d'Ariane">
        <Link href="/" className="hover:text-berry-600">
          Accueil
        </Link>
        <span className="mx-2 text-ink-300">/</span>
        <span className="text-ink-900">{title}</span>
      </nav>

      {/* Header */}
      <header className="mb-10">
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-ink-900 tracking-tight">
          {title}
        </h1>
        <p className="text-sm text-ink-500 mt-3">
          Dernière mise à jour :{' '}
          <time dateTime={lastUpdated}>{lastUpdated}</time>
        </p>
      </header>

      {/* Layout 2 colonnes si TOC */}
      <div className={toc ? 'grid gap-10 lg:grid-cols-[220px_1fr]' : ''}>
        {toc && (
          <aside className="hidden lg:block">
            <div className="sticky top-24">
              <p className="text-xs font-semibold uppercase tracking-wider text-ink-400 mb-3">
                Sommaire
              </p>
              <nav className="space-y-1">
                {toc.map((item) => (
                  <a
                    key={item.id}
                    href={`#${item.id}`}
                    className="block text-sm text-ink-600 hover:text-berry-600 py-1 transition-colors"
                  >
                    {item.label}
                  </a>
                ))}
              </nav>
            </div>
          </aside>
        )}

        <article className="legal-prose max-w-3xl">{children}</article>
      </div>
    </div>
  )
}