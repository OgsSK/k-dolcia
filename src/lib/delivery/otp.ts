// src/lib/delivery/otp.ts

import { randomInt } from 'crypto'

export function generateOtp(): string {
  return String(randomInt(0, 1_000_000)).padStart(6, '0')
}

export const OTP_ELIGIBLE_STATUSES = [
  'accepted',
  'preparing',
  'ready_for_pickup',
  'awaiting_delivery',
  'in_delivery',
] as const

export const OTP_VALIDATION_STATUSES = [
  'ready_for_pickup',
  'awaiting_delivery',
  'in_delivery',
] as const