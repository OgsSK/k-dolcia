'use client'

import { useState, FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { Search } from 'lucide-react'
import { Input } from '@/components/ui/input'

interface SearchBarProps {
  className?: string
  placeholder?: string
}

export function SearchBar({
  className,
  placeholder = 'Rechercher un dessert, une boutique...',
}: SearchBarProps) {
  const router = useRouter()
  const [query, setQuery] = useState('')

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const trimmed = query.trim()
    if (!trimmed) return
    router.push(`/recherche?q=${encodeURIComponent(trimmed)}`)
  }

  return (
    <form onSubmit={handleSubmit} className={className}>
      <div className="relative flex items-center">
        <Search className="absolute left-3.5 h-4 w-4 text-ink-400 pointer-events-none" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={placeholder}
          className="pl-10 pr-3 rounded-full border-cream-300 bg-cream-100 focus:bg-white focus:border-berry-400"
          aria-label="Rechercher"
        />
      </div>
    </form>
  )
}