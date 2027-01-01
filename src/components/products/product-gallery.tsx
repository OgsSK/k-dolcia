'use client'

import { useState } from 'react'
import Image from 'next/image'

interface ProductGalleryProps {
  images: { url: string; is_primary: boolean }[]
  productName: string
}

export function ProductGallery({ images, productName }: ProductGalleryProps) {
  const sorted = [...images].sort(
    (a, b) => Number(b.is_primary) - Number(a.is_primary)
  )
  const [activeIdx, setActiveIdx] = useState(0)
  const active = sorted[activeIdx]

  if (sorted.length === 0) {
    return (
      <div className="aspect-square bg-cream-100 rounded-xl flex items-center justify-center text-6xl">
        🍰
      </div>
    )
  }

  return (
    <div className="space-y-3">
      <div className="relative aspect-square bg-cream-100 rounded-xl overflow-hidden">
        <Image
          src={active.url}
          alt={productName}
          fill
          unoptimized
          sizes="(max-width: 1024px) 100vw, 50vw"
          priority
          className="object-cover"
        />
      </div>

      {sorted.length > 1 && (
        <div className="grid grid-cols-5 gap-2">
          {sorted.map((img, i) => (
            <button
              key={img.url}
              onClick={() => setActiveIdx(i)}
              className={`relative aspect-square rounded-lg overflow-hidden border-2 transition-colors ${
                i === activeIdx ? 'border-berry-600' : 'border-transparent'
              }`}
              aria-label={`Image ${i + 1}`}
            >
              <Image
                src={img.url}
                alt=""
                fill
                unoptimized
                sizes="80px"
                className="object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}