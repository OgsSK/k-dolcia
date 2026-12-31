import { io } from 'next/cache'
import { AlertTriangle } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'

export async function SuspensionBanner() {
  await io()

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return null

  const { data: seller } = await supabase
    .from('seller_profiles')
    .select('status, suspension_reason')
    .eq('user_id', user.id)
    .maybeSingle()

  if (!seller || seller.status !== 'suspended') return null

  return (
    <div className="bg-red-50 border-b border-red-200">
      <div className="mx-auto max-w-7xl px-4 lg:px-8 py-3 flex items-start gap-3">
        <AlertTriangle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
        <div className="flex-1 text-sm">
          <p className="font-semibold text-red-900">
            Votre boutique est actuellement suspendue
          </p>
          {seller.suspension_reason && (
            <p className="text-red-800 mt-1">
              <strong>Motif :</strong> {seller.suspension_reason}
            </p>
          )}
          <p className="text-red-700 text-xs mt-2">
            Vos produits ne sont plus visibles sur la plateforme. Contactez le
            support pour demander une réactivation.
          </p>
        </div>
      </div>
    </div>
  )
}