import { NextResponse } from 'next/server'
import { getFavoriteIdsAction } from '@/actions/favorites'

export async function GET() {
  const data = await getFavoriteIdsAction()
  return NextResponse.json(data, {
    headers: { 'Cache-Control': 'private, no-store' },
  })
}
