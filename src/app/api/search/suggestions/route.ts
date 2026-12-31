import { NextResponse, type NextRequest } from 'next/server'
import { searchSuggestionsAction } from '@/actions/search'

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get('q') ?? ''
  const data = await searchSuggestionsAction(q.slice(0, 100))
  return NextResponse.json(data, {
    headers: { 'Cache-Control': 'public, max-age=30' },
  })
}
