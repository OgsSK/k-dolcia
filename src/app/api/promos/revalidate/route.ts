// src/app/api/promos/revalidate/route.ts

import { revalidateTag } from 'next/cache'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  const expected = process.env.REVALIDATE_SECRET

  // Si un secret est configuré, exiger le Bearer token
  if (expected) {
    const auth = request.headers.get('authorization')
    if (auth !== `Bearer ${expected}`) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
  }

  revalidateTag('promos')

  return NextResponse.json({
    revalidated: true,
    tag: 'promos',
    timestamp: new Date().toISOString(),
  })
}

// Optionnel : healthcheck
export async function GET() {
  return NextResponse.json({ ok: true, endpoint: '/api/promos/revalidate' })
}