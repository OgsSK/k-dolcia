export const DEFAULT_PAGE_SIZE = 20

export interface PaginationParams {
  page: number
  pageSize: number
  offset: number
  limit: number
}

export function parsePagination(
  searchParams: Record<string, string | string[] | undefined>,
  defaultSize = DEFAULT_PAGE_SIZE
): PaginationParams {
  const rawPage = Array.isArray(searchParams.page)
    ? searchParams.page[0]
    : searchParams.page
  const page = Math.max(1, parseInt(rawPage ?? '1', 10) || 1)
  const pageSize = defaultSize
  return {
    page,
    pageSize,
    offset: (page - 1) * pageSize,
    limit: pageSize,
  }
}

export function totalPages(total: number, pageSize: number): number {
  return Math.max(1, Math.ceil(total / pageSize))
}