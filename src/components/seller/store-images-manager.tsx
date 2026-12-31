'use client'

import { useRouter } from 'next/navigation'
import { StoreImageUploader } from './store-image-uploader'
import { updateStoreImageAction } from '@/actions/store'

interface StoreImagesManagerProps {
  userId: string
  storeId: string
  logoUrl: string | null
  coverUrl: string | null
}

export function StoreImagesManager({
  userId,
  storeId,
  logoUrl,
  coverUrl,
}: StoreImagesManagerProps) {
  const router = useRouter()

  async function saveImage(type: 'logo' | 'cover', url: string | null) {
    const res = await updateStoreImageAction({ type, url })
    if (res && 'success' in res) {
      router.refresh()
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-sm font-semibold text-ink-900 mb-3">
          Logo de la boutique
        </h3>
        <StoreImageUploader
          userId={userId}
          storeId={storeId}
          type="logo"
          value={logoUrl}
          onUploaded={(url) => saveImage('logo', url)}
          onRemoved={() => saveImage('logo', null)}
        />
      </div>

      <div className="pt-6 border-t border-cream-300">
        <h3 className="text-sm font-semibold text-ink-900 mb-3">
          Bannière (image de couverture)
        </h3>
        <StoreImageUploader
          userId={userId}
          storeId={storeId}
          type="cover"
          value={coverUrl}
          onUploaded={(url) => saveImage('cover', url)}
          onRemoved={() => saveImage('cover', null)}
        />
      </div>
    </div>
  )
}