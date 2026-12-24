// 资讯归档的查询规则（纯函数，浏览器 islands 与构建期同语义）：
// 排序口径与 src/snapshot/derive.ts 的 compareFeaturedLatest / compareFeaturedHot 一致。
import type { FeaturedContent } from '../../content/featured'

export type NewsSort = 'latest' | 'hot'

/** 归档查询只需要这些字段；索引里的完整 FeaturedContent 可直接传入。 */
export interface FeaturedArchiveItem {
  content_id: number
  category: string
  view_count: number
  published_at?: string | null
}

export interface NewsArchiveState<T extends FeaturedArchiveItem = FeaturedContent> {
  items: T[]
  page: number
  pages: number
  total: number
  sort: NewsSort
}

export const NEWS_PAGE_SIZE = 9

function timeValue(value?: string | null): number | null {
  if (!value) return null
  const parsed = Date.parse(value)
  return Number.isNaN(parsed) ? null : parsed
}

/** 最新排序：published_at DESC, content_id DESC。 */
export function compareFeaturedLatest(a: Pick<FeaturedArchiveItem, 'published_at' | 'content_id'>, b: Pick<FeaturedArchiveItem, 'published_at' | 'content_id'>): number {
  const left = timeValue(a.published_at)
  const right = timeValue(b.published_at)
  if (left !== right) {
    if (left === null) return 1
    if (right === null) return -1
    return right - left
  }
  return b.content_id - a.content_id
}

/** 热点排序：view_count DESC，同阅读量按最新排序。 */
export function compareFeaturedHot(a: Pick<FeaturedArchiveItem, 'published_at' | 'content_id' | 'view_count'>, b: Pick<FeaturedArchiveItem, 'published_at' | 'content_id' | 'view_count'>): number {
  return b.view_count - a.view_count || compareFeaturedLatest(a, b)
}

/** 从 location.search 解析排序与页码；非法值回退 latest / 第 1 页。 */
export function parseArchiveSearch(search: string): { page: number; sort: NewsSort } {
  const params = new URLSearchParams(search)
  const rawPage = params.get('page')
  const value = rawPage === null ? Number.NaN : Number(rawPage)
  const page = Number.isSafeInteger(value) && value > 0 ? value : 1
  const sort: NewsSort = params.get('sort') === 'hot' ? 'hot' : 'latest'
  return { page, sort }
}

export interface FeaturedArchiveQuery {
  category?: string
  sort?: NewsSort
  page?: number
  pageSize?: number
}

/** 与构建期 featuredArchive 同口径：先按分类过滤，再按页码切片。 */
export function queryFeaturedArchive<T extends FeaturedArchiveItem>(items: readonly T[], options: FeaturedArchiveQuery = {}): NewsArchiveState<T> {
  const sort: NewsSort = options.sort === 'hot' ? 'hot' : 'latest'
  const ordered = sort === 'hot' ? [...items].sort(compareFeaturedHot) : [...items].sort(compareFeaturedLatest)
  const filtered = options.category ? ordered.filter(entry => entry.category === options.category) : ordered
  const page = Number.isInteger(options.page) && (options.page as number) > 0 ? (options.page as number) : 1
  const pageSize = Number.isInteger(options.pageSize) && (options.pageSize as number) > 0 ? (options.pageSize as number) : NEWS_PAGE_SIZE
  const total = filtered.length
  const pages = total === 0 ? 0 : Math.ceil(total / pageSize)
  return {
    items: filtered.slice((page - 1) * pageSize, page * pageSize),
    page,
    pages,
    total,
    sort
  }
}

/** 归档 URL：默认排序与第 1 页不写进查询串；sort 在 page 之前（与旧站链接输出一致）。 */
export function archiveHref(path: string, page: number, sort: NewsSort): string {
  const params = new URLSearchParams()
  if (sort === 'hot') params.set('sort', 'hot')
  if (page > 1) params.set('page', String(page))
  const query = params.toString()
  return query ? path + '?' + query : path
}

/** 分页条：最多 7 个数字，超长时用省略号折叠中段。 */
export function paginationItems(pages: number, current: number): (number | '…')[] {
  const total = pages
  if (total <= 0) return []
  if (total <= 7) return Array.from({ length: total }, (_, index) => index + 1)
  if (current <= 4) return [1, 2, 3, 4, 5, '…', total]
  if (current >= total - 3) return [1, '…', total - 4, total - 3, total - 2, total - 1, total]
  return [1, '…', current - 1, current, current + 1, '…', total]
}