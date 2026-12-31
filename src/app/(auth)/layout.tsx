import Link from 'next/link'

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="min-h-screen flex flex-col bg-cream-50">
      <header className="p-6">
        <Link
          href="/"
          className="inline-flex items-baseline hover:opacity-80 transition-opacity"
        >
          <span className="font-serif text-2xl font-bold text-ink-900 tracking-tight">
            K&apos;Dolcia
          </span>
          <span className="font-serif text-2xl font-bold text-honey-500 ml-0.5">
            .
          </span>
        </Link>
      </header>
      <main className="flex-1 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-md">{children}</div>
      </main>
    </div>
  )
}