import 'server-only'
import { cacheLife, cacheTag } from 'next/cache'
import { getDefaultCommissionRate } from './rate'

export const COMMISSION_RATE_TAG = 'commission-rate'

// Taux standard affiché dans les textes publics (invalidé quand l'admin le change)
export async function getPublicCommissionRate() {
  'use cache'
  cacheLife('hours')
  cacheTag(COMMISSION_RATE_TAG)
  return getDefaultCommissionRate()
}

export function formatRate(rate: number) {
  return `${rate.toLocaleString('fr-FR')} %`
}
