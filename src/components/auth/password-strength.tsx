'use client'

import { useMemo } from 'react'

interface Props {
  password: string
  className?: string
}

function evaluate(pw: string) {
  const checks = {
    length: pw.length >= 8,
    long: pw.length >= 12,
    caseMix: /[a-z]/.test(pw) && /[A-Z]/.test(pw),
    digit: /\d/.test(pw),
    symbol: /[^A-Za-z0-9]/.test(pw),
  }

  let score: 0 | 1 | 2 | 3 | 4 = 0
  if (pw.length > 0) {
    const base =
      (checks.length ? 1 : 0) +
      (checks.caseMix ? 1 : 0) +
      (checks.digit ? 1 : 0) +
      (checks.symbol ? 1 : 0)
    score = Math.min(base, 4) as 0 | 1 | 2 | 3 | 4
    if (checks.long && score >= 3) score = 4
  }

  const hints: string[] = []
  if (!checks.length) hints.push('8 caractères minimum')
  if (!checks.caseMix) hints.push('majuscules + minuscules')
  if (!checks.digit) hints.push('un chiffre')
  if (!checks.symbol) hints.push('un caractère spécial')

  const map = {
    0: { label: 'Trop court', color: 'text-danger-600', barColor: 'bg-danger-500' },
    1: { label: 'Faible', color: 'text-danger-600', barColor: 'bg-danger-500' },
    2: { label: 'Moyen', color: 'text-warning-600', barColor: 'bg-warning-500' },
    3: { label: 'Bon', color: 'text-berry-600', barColor: 'bg-berry-500' },
    4: { label: 'Excellent', color: 'text-success-600', barColor: 'bg-success-500' },
  } as const

  return { score, hints, ...map[score] }
}

export function PasswordStrength({ password, className }: Props) {
  const s = useMemo(() => evaluate(password), [password])

  if (!password) return null

  return (
    <div className={className}>
      <div className="flex gap-1" aria-hidden>
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className={`h-1.5 flex-1 rounded-full transition-colors ${
              i < s.score ? s.barColor : 'bg-cream-200'
            }`}
          />
        ))}
      </div>

      <div className="mt-1.5 flex items-start justify-between gap-3">
        <p className={`text-xs font-medium ${s.color}`} aria-live="polite">
          Force : {s.label}
        </p>
        {s.hints.length > 0 && (
          <p className="text-xs text-ink-400 text-right">
            Il manque : {s.hints.join(', ')}
          </p>
        )}
      </div>
    </div>
  )
}