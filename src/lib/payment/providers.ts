// src/lib/payment/providers.ts

export type PaymentProvider =
  | 'orange_money'
  | 'moov_money'
  | 'wave'
  | 'mtn_money'
  | 'other'

export const PAYMENT_PROVIDERS: {
  value: PaymentProvider
  label: string
  requiresSmsReference: boolean
}[] = [
  { value: 'orange_money', label: 'Orange Money', requiresSmsReference: true },
  { value: 'moov_money', label: 'Moov Money', requiresSmsReference: true },
  { value: 'wave', label: 'Wave', requiresSmsReference: false },
  { value: 'mtn_money', label: 'MTN Money', requiresSmsReference: true },
  { value: 'other', label: 'Autre', requiresSmsReference: true },
]

export function getProviderLabel(
  provider: string | null | undefined,
  customLabel?: string | null
): string {
  if (!provider) return 'mobile money'
  if (provider === 'other') return customLabel?.trim() || 'mobile money'
  return (
    PAYMENT_PROVIDERS.find((p) => p.value === provider)?.label ?? 'mobile money'
  )
}

export function getReferenceFieldLabel(
  provider: string | null | undefined,
  customLabel?: string | null
): string {
  const providerLabel = getProviderLabel(provider, customLabel)
  const meta = PAYMENT_PROVIDERS.find((p) => p.value === provider)
  if (meta?.requiresSmsReference === false) {
    return `Référence de transaction ${providerLabel}`
  }
  return `Référence du SMS ${providerLabel}`
}