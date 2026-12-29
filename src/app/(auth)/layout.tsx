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
          className="inline-flex items-center gap-2 font-bold text-xl text-chocolate-900 hover:text-chocolate-700 transition-colors"
        >
          <span aria-hidden>🍰</span>
          <span>K&apos;Dolcia</span>
        </Link>
      </header>
      <main className="flex-1 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-md">{children}</div>
      </main>
    </div>
  )
}