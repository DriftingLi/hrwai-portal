import { describe, expect, it } from 'vitest'
import {
  archiveHref,
  compareFeaturedHot,
  compareFeaturedLatest,
  paginationItems,
  parseArchiveSearch,
  queryFeaturedArchive
} from '../archive-query'

type Item = { content_id: number; title: string; category: string; view_count: number; published_at?: string | null }

function item(id: number, category: string, views: number, published: string | null): Item {
  return { content_id: id, title: '文章 ' + id, category, view_count: views, published_at: published }
}

const items: Item[] = [
  item(1, 'company', 5, '2026-01-01T00:00:00Z'),
  item(2, 'company', 50, '2026-01-03T00:00:00Z'),
  item(3, 'industry', 20, '2026-01-02T00:00:00Z'),
  item(4, 'company', 50, '2026-01-03T00:00:00Z'),
  item(5, 'industry', 1, null)
]

describe('news archive query logic', () => {
  it('parses sort and page from a query string with safe fallbacks', () => {
    expect(parseArchiveSearch('')).toEqual({ page: 1, sort: 'latest' })
    expect(parseArchiveSearch('?sort=hot&page=3')).toEqual({ page: 3, sort: 'hot' })
    expect(parseArchiveSearch('?sort=unknown&page=2')).toEqual({ page: 2, sort: 'latest' })
    expect(parseArchiveSearch('?page=0')).toEqual({ page: 1, sort: 'latest' })
    expect(parseArchiveSearch('?page=-2')).toEqual({ page: 1, sort: 'latest' })
    expect(parseArchiveSearch('?page=2.5')).toEqual({ page: 1, sort: 'latest' })
    expect(parseArchiveSearch('?page=abc')).toEqual({ page: 1, sort: 'latest' })
  })

  it('orders latest by published_at desc then content_id desc, null dates last', () => {
    const ordered = [...items].sort(compareFeaturedLatest).map(entry => entry.content_id)
    expect(ordered).toEqual([4, 2, 3, 1, 5])
  })

  it('orders hot by view_count desc with latest as tie-breaker', () => {
    const ordered = [...items].sort(compareFeaturedHot).map(entry => entry.content_id)
    expect(ordered).toEqual([4, 2, 3, 1, 5])
  })

  it('filters category, paginates and reports total/pages like the build-time archive', () => {
    const page1 = queryFeaturedArchive(items, { category: 'company', pageSize: 2 })
    expect(page1).toMatchObject({ page: 1, pages: 2, total: 3, sort: 'latest' })
    expect(page1.items.map(entry => entry.content_id)).toEqual([4, 2])
    const page2 = queryFeaturedArchive(items, { category: 'company', page: 2, pageSize: 2 })
    expect(page2.items.map(entry => entry.content_id)).toEqual([1])
    expect(page2.pages).toBe(2)
  })

  it('falls back to page 1 and latest for invalid options', () => {
    expect(queryFeaturedArchive(items, { page: 0, sort: 'hot', pageSize: 0 })).toMatchObject({
      page: 1, sort: 'hot', total: 5, pages: 1
    })
    const empty = queryFeaturedArchive([], { page: 4 })
    expect(empty).toEqual({ items: [], page: 4, pages: 0, total: 0, sort: 'latest' })
  })

  it('builds archive hrefs with sort first and omits default params', () => {
    expect(archiveHref('/news', 1, 'latest')).toBe('/news')
    expect(archiveHref('/news', 2, 'latest')).toBe('/news?page=2')
    expect(archiveHref('/en/news', 3, 'hot')).toBe('/en/news?sort=hot&page=3')
    expect(archiveHref('/ru/news', 1, 'hot')).toBe('/ru/news?sort=hot')
  })

  it('builds compact pagination windows', () => {
    expect(paginationItems(5, 1)).toEqual([1, 2, 3, 4, 5])
    expect(paginationItems(10, 2)).toEqual([1, 2, 3, 4, 5, '…', 10])
    expect(paginationItems(10, 6)).toEqual([1, '…', 5, 6, 7, '…', 10])
    expect(paginationItems(10, 9)).toEqual([1, '…', 6, 7, 8, 9, 10])
  })
})