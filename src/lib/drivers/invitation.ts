// src/lib/drivers/invitation.ts

import { buildUrl } from '@/lib/email/client'

export const INVITATION_TTL_DAYS = 7

export function buildInvitationUrl(token: string): string {
  return buildUrl(`/livreur/activation?token=${token}`)
}

export function generateInviteToken(): string {
  return crypto.randomUUID()
}

export function buildInviteExpiry(): string {
  const d = new Date()
  d.setDate(d.getDate() + INVITATION_TTL_DAYS)
  return d.toISOString()
}

export function isInvitationExpired(
  expiresAt: string | null | undefined
): boolean {
  if (!expiresAt) return true
  return new Date(expiresAt).getTime() < Date.now()
}