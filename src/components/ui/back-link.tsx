import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'

interface Props {
  href: string
  label?: string
  className?: string
}

export function BackLink({ href, label = 'Retour', className = '' }: Props) {
  return (
    <Link
      href={href}
      className={`inline-flex items-center gap-1.5 text-sm font-medium text-ink-600 hover:text-berry-600 transition-colors ${className}`}
    >
      <ArrowLeft className="h-4 w-4" />
      {label}
    </Link>
  )
}