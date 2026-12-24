// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import NewsArchive from '../NewsArchive.vue'
import { queryFeaturedArchive, type NewsArchiveState } from '../archive-query'
import type { FeaturedContent } from '../../../content/featured'

function item(id: number, category: string, views: number, published: string | null, language: 'zh' | 'en' | 'ru' = 'zh', label = category): FeaturedContent {
  return {
    content_id: id, title: '文章 ' + id, summary: '摘要 ' + id, cover_image: '/images/hero-roads-800.webp',
    category, category_label: label, language, source: '官网', status: 1, view_count: views,
    sort_order: 0, created_at: '', updated_at: '', published_at: published
  }
}

const zhItems: FeaturedContent[] = Array.from({ length: 12 }, (_, i) => {
  const id = 101 + i
  const category = ['company', 'industry', 'product', 'news'][i % 4]!
  const label = { company: '公司动态', industry: '行业新闻', product: '产品资讯', news: '政策法规' }[category]!
  return item(id, category, (i * 7) % 5, `2026-01-${String(i + 1).padStart(2, '0')}T00:00:00Z`, 'zh', label)
})
const zhInitial = queryFeaturedArchive(zhItems, {})
const zhCompanyInitial = queryFeaturedArchive(zhItems, { category: 'company' })

const enItems: FeaturedContent[] = Array.from({ length: 20 }, (_, i) =>
  item(201 + i, 'industry', i % 6, `2026-02-${String(i + 1).padStart(2, '0')}T00:00:00Z`, 'en', 'Industry News')
)
const ruItems: FeaturedContent[] = Array.from({ length: 10 }, (_, i) =>
  item(301 + i, 'company', i % 4, `2026-03-${String(i + 1).padStart(2, '0')}T00:00:00Z`, 'ru', 'Новости компании')
)

const fetchMock = vi.fn()
let wrapper: VueWrapper | undefined

function respondWith(items: FeaturedContent[]) {
  return { ok: true, status: 200, json: async () => ({ version: 1, generatedAt: '2026-01-01T00:00:00Z', locale: 'zh', items }) }
}

function mountArchive(overrides: Partial<{ locale: 'zh' | 'en' | 'ru'; category?: string; initial: NewsArchiveState; archivePath: string }> = {}) {
  wrapper = mount(NewsArchive, {
    props: { locale: 'zh', initial: zhInitial, archivePath: '/news', ...overrides },
    attachTo: document.body
  })
  return wrapper
}

beforeEach(() => {
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})
afterEach(() => {
  wrapper?.unmount(); wrapper = undefined
  window.history.replaceState(null, '', '/')
  vi.unstubAllGlobals()
})

describe('NewsArchive', () => {
  it('renders the build-time default page as static HTML without fetching', () => {
    const w = mountArchive()
    expect(fetchMock).not.toHaveBeenCalled()
    expect(w.findAll('.news-tabs a').map(link => link.text())).toEqual(['全部', '公司动态', '行业新闻', '产品资讯', '政策法规'])
    expect(w.get('.news-tabs a[aria-current="page"]').text()).toBe('全部')
    expect(w.findAll('.news-card')).toHaveLength(9)
    expect(w.get('.news-card__link').attributes('href')).toBe('/content/112')
    expect(w.get('.news-card').text()).toContain('政策法规')
    expect(w.get('.sort-tabs a[aria-current="true"]').text()).toBe('最新资讯')
    expect(w.findAll('.news-pagination a').some(link => link.text() === '上一页')).toBe(false)
    expect(w.find('.news-pagination a[aria-label="第 1 页"]').exists()).toBe(true)
    expect(w.get('.news-pagination a[aria-label="第 2 页"]').attributes('href')).toBe('/news?page=2')
    const next = w.findAll('.news-pagination a').find(link => link.text() === '下一页')!
    expect(next.attributes('href')).toBe('/news?page=2')
  })

  it('omits labels for hidden categories while keeping their cards reachable', () => {
    const hidden = [item(120, 'exam', 1, '2026-01-20T00:00:00Z', 'zh', '考情'), ...zhItems.slice(0, 2)]
    const w = mountArchive({ initial: { items: hidden, page: 1, pages: 1, total: 3, sort: 'latest' } })
    expect(w.get('.news-card__link').attributes('href')).toBe('/content/120')
    expect(w.get('.news-card').text()).not.toContain('考情')
    expect(w.get('.news-card .news-card__meta').find('span').exists()).toBe(false)
  })

  it('applies deep-linked sort/page queries from the static featured index JSON', async () => {
    window.history.replaceState(null, '', '/news?sort=hot&page=2')
    fetchMock.mockResolvedValue(respondWith(zhItems))
    const w = mountArchive()
    await flushPromises()
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock.mock.calls[0]![0]).toBe('/indexes/featured-zh.json')
    expect(fetchMock.mock.calls.some(call => String(call[0]).startsWith('/api'))).toBe(false)
    const cards = w.findAll('.news-card__link').map(link => link.attributes('href'))
    expect(cards).toEqual(['/content/111', '/content/106', '/content/101'])
    expect(w.get('.sort-tabs a[aria-current="true"]').text()).toBe('热点资讯')
    expect(w.get('.news-pagination a[aria-current="page"]').text()).toBe('2')
    const prev = w.findAll('.news-pagination a').find(link => link.text() === '上一页')!
    expect(prev.attributes('href')).toBe('/news?sort=hot')
  })

  it('updates URL query and list on sort/pagination clicks, reading the index only once', async () => {
    fetchMock.mockResolvedValue(respondWith(zhItems))
    const w = mountArchive()
    await w.get('.sort-tabs a:nth-of-type(2)').trigger('click')
    await flushPromises()
    expect(window.location.pathname + window.location.search).toBe('/news?sort=hot')
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(w.get('.news-card__link').attributes('href')).toBe('/content/108')
    const next = w.findAll('.news-pagination a').find(link => link.text() === '下一页')!
    expect(next.attributes('href')).toBe('/news?sort=hot&page=2')
    await next.trigger('click')
    await flushPromises()
    expect(window.location.pathname + window.location.search).toBe('/news?sort=hot&page=2')
    expect(w.findAll('.news-card__link').map(link => link.attributes('href'))).toEqual(['/content/111', '/content/106', '/content/101'])
    await w.get('.sort-tabs a:nth-of-type(1)').trigger('click')
    await flushPromises()
    expect(window.location.pathname + window.location.search).toBe('/news')
    expect(w.get('.news-card__link').attributes('href')).toBe('/content/112')
    expect(fetchMock).toHaveBeenCalledTimes(1)
    // 浏览器后退/前进：按当前 location.search 重新套用已缓存的索引。
    window.history.pushState(null, '', '/news?sort=hot&page=2')
    window.dispatchEvent(new PopStateEvent('popstate'))
    await flushPromises()
    expect(w.get('.news-card__link').attributes('href')).toBe('/content/111')
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('keeps the category filter and category URL on zh category pages', async () => {
    window.history.replaceState(null, '', '/news/company')
    fetchMock.mockResolvedValue(respondWith(zhItems))
    const w = mountArchive({ category: 'company', initial: zhCompanyInitial, archivePath: '/news' })
    expect(w.get('.news-tabs a[aria-current="page"]').text()).toBe('公司动态')
    expect(w.findAll('.news-card__link').map(link => link.attributes('href'))).toEqual(['/content/109', '/content/105', '/content/101'])
    await w.get('.sort-tabs a:nth-of-type(2)').trigger('click')
    await flushPromises()
    expect(window.location.pathname + window.location.search).toBe('/news/company?sort=hot')
    expect(w.findAll('.news-card__link').map(link => link.attributes('href'))).toEqual(['/content/105', '/content/109', '/content/101'])
    expect(w.get('.news-tabs a[aria-current="page"]').attributes('href')).toBe('/news/company')
  })

  it('uses the English feed, localized labels and localized routes', async () => {
    window.history.replaceState(null, '', '/en/news?page=2&sort=hot')
    fetchMock.mockResolvedValue(respondWith(enItems))
    const initial = queryFeaturedArchive(enItems, {})
    const w = mountArchive({ locale: 'en', initial, archivePath: '/en/news' })
    await flushPromises()
    expect(fetchMock).toHaveBeenCalledWith('/indexes/featured-en.json', expect.anything())
    expect(fetchMock.mock.calls[0]![1]).toEqual({ headers: { accept: 'application/json' } })
    expect(w.find('.news-tabs').exists()).toBe(false)
    expect(w.get('.news-card__link').attributes('href')).toMatch(/^\/en\/content\/\d+$/)
    expect(w.get('.news-card').text()).toContain('Industry News')
    expect(w.get('.sort-tabs a[aria-current="true"]').text()).toBe('Most read')
    expect(w.get('.news-pagination a[aria-current="page"]').text()).toBe('2')
    expect(w.get('.news-pagination a[aria-label="Page 3"]').attributes('href')).toBe('/en/news?sort=hot&page=3')
  })

  it('uses the Russian feed and localizes article and pagination links', async () => {
    window.history.replaceState(null, '', '/ru/news?page=2')
    fetchMock.mockResolvedValue(respondWith(ruItems))
    const initial = queryFeaturedArchive(ruItems, {})
    const w = mountArchive({ locale: 'ru', initial, archivePath: '/ru/news' })
    await flushPromises()
    expect(fetchMock).toHaveBeenCalledWith('/indexes/featured-ru.json', expect.anything())
    expect(w.get('.news-card__link').attributes('href')).toMatch(/^\/ru\/content\/\d+$/)
    expect(w.get('.news-card').text()).toContain('Новости компании')
    expect(w.get('.news-pagination a[aria-label="Страница 2"]').attributes('href')).toBe('/ru/news?page=2')
    expect(w.findAll('.sort-tabs a').map(link => link.text())).toEqual(['Последние', 'Популярные'])
  })

  it('shows the localized unavailable message when the static index cannot be loaded', async () => {
    window.history.replaceState(null, '', '/news?sort=hot')
    fetchMock.mockResolvedValue({ ok: false, status: 503, json: async () => ({}) })
    const w = mountArchive({ locale: 'en', initial: queryFeaturedArchive(enItems, {}), archivePath: '/en/news' })
    await flushPromises()
    expect(w.find('.news-card').exists()).toBe(false)
    expect(w.get('.portal-empty').text()).toBe('News is temporarily unavailable.')
  })
})