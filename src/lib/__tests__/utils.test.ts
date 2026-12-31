import { describe, it, expect } from 'vitest'
import { cn, formatRelativeTime } from '@/lib/utils'
import { parsePagination, totalPages } from '@/lib/pagination'

describe('cn', () => {
  it('merges classes correctly', () => {
    expect(cn('px-2', 'px-4')).toBe('px-4')
    expect(cn('text-red-500', false && 'hidden')).toBe('text-red-500')
    expect(cn('a', 'b', 'c')).toBe('a b c')
  })
})

describe('formatRelativeTime', () => {
  it('returns "À l\'instant" for very recent dates', () => {
    const now = new Date().toISOString()
    expect(formatRelativeTime(now)).toBe("À l'instant")
  })

  it('returns minutes for dates < 1 hour ago', () => {
    const fiveMinAgo = new Date(Date.now() - 5 * 60 * 1000).toISOString()
    expect(formatRelativeTime(fiveMinAgo)).toBe('Il y a 5 min')
  })

  it('returns hours for dates < 1 day ago', () => {
    const threeHoursAgo = new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString()
    expect(formatRelativeTime(threeHoursAgo)).toBe('Il y a 3 h')
  })

  it('returns days for dates < 7 days ago', () => {
    const twoDaysAgo = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString()
    expect(formatRelativeTime(twoDaysAgo)).toBe('Il y a 2 j')
  })

  it('returns date string for old dates', () => {
    const oldDate = new Date('2024-01-15').toISOString()
    const result = formatRelativeTime(oldDate)
    expect(result).toMatch(/2024/)
  })
})

describe('parsePagination', () => {
  it('uses default page when missing', () => {
    const result = parsePagination({})
    expect(result.page).toBe(1)
    expect(result.pageSize).toBe(20)
    expect(result.offset).toBe(0)
  })

  it('parses page from query', () => {
    const result = parsePagination({ page: '3' })
    expect(result.page).toBe(3)
    expect(result.offset).toBe(40)
  })

  it('clamps invalid pages to 1', () => {
    expect(parsePagination({ page: '0' }).page).toBe(1)
    expect(parsePagination({ page: '-5' }).page).toBe(1)
    expect(parsePagination({ page: 'abc' }).page).toBe(1)
  })

  it('handles array query params', () => {
    const result = parsePagination({ page: ['2', '3'] })
    expect(result.page).toBe(2)
  })
})

describe('totalPages', () => {
  it('calculates pages correctly', () => {
    expect(totalPages(0, 20)).toBe(1)
    expect(totalPages(19, 20)).toBe(1)
    expect(totalPages(20, 20)).toBe(1)
    expect(totalPages(21, 20)).toBe(2)
    expect(totalPages(100, 20)).toBe(5)
  })
})