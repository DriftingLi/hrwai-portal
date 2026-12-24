import { describe, expect, it } from 'vitest'
import { parseBuildEnv } from '../../config/env'
import rawFixture from '../fixtures/portal-snapshot.json'
import { SnapshotLoadError } from '../errors'
import { loadSnapshotFromApi } from '../api-loader'

const config = parseBuildEnv({
  PORTAL_SITE_URL: 'https://www.hrwai.cn',
  PORTAL_SNAPSHOT_MODE: 'api',
  PORTAL_API_BASE: 'https://api.example.com/',
  PORTAL_MEDIA_BASE: 'https://cdn.example.com/assets/',
  PORTAL_SNAPSHOT_TIMEOUT_MS: '1000'
})
const GENERATED_AT = '2026-02-01T00:00:00.000Z'

function json(data: unknown, code = 200, status = 200) {
  return new Response(JSON.stringify({ code, message: code === 200 ? 'success' : 'error', data }), {
    status,
    headers: { 'content-type': 'application/json' }
  })
}

function createFakeBackend(options: { pageSize?: number } = {}) {
  const raw = structuredClone(rawFixture) as any
  raw.products[0].image = '/api/portal/product-images/hero-uuid'
  raw.products[0].images = ['/api/portal/product-images/hero-uuid', '/static/uploads/product/side.webp']
  raw.featured.zh[0].cover_image = '/static/uploads/featured/cover.webp'
  raw.featured.zh.find((a: any) => a.content_id === 106).docx_url = '/static/uploads/featured/sample.docx'
  const calls: string[] = []
  const pageSize = options.pageSize ?? 2
  const baseFetch: typeof fetch = async (input, init) => {
    const url = new URL(String(input))
    calls.push(url.pathname + url.search)
    const supply = init?.signal?.aborted ? Promise.reject(init.signal.reason) : undefined
    if (supply) return supply
    const path = url.pathname
    if (path === '/api/portal/products') {
      return json(raw.products.map((p: any) => ({
        id: p.id, category: p.category, name: p.name, model: p.model, model_i18n: p.model_i18n,
        description: p.description, description_i18n: p.description_i18n, image: p.image, images: p.images
      })))
    }
    if (path.startsWith('/api/portal/products/')) {
      const id = decodeURIComponent(path.slice('/api/portal/products/'.length))
      const product = raw.products.find((p: any) => p.id === id)
      return product ? json(product) : json(null, 404, 404)
    }
    if (path === '/api/featured-contents') {
      const language = url.searchParams.get('language')!
      const page = Number(url.searchParams.get('page') ?? '1')
      const all = raw.featured[language] as any[]
      const pages = Math.ceil(all.length / pageSize)
      const items = all.slice((page - 1) * pageSize, page * pageSize).map((a: any) => ({
        content_id: a.content_id, title: a.title, summary: a.summary, cover_image: a.cover_image, category: a.category,
        category_label: a.category_label, language: a.language, source: a.source, status: a.status,
        view_count: a.view_count, sort_order: a.sort_order, created_at: a.created_at, updated_at: a.updated_at, published_at: a.published_at
      }))
      return json({ items, page, pages, total: all.length })
    }
    if (path.startsWith('/api/featured-content/')) {
      const id = Number(path.slice('/api/featured-content/'.length))
      const article = [...raw.featured.zh, ...raw.featured.en, ...raw.featured.ru].find((a: any) => a.content_id === id)
      return article ? json(article) : json(null, 404, 404)
    }
    if (path === '/api/portal/cases') {
      return json({
        items: raw.cases.items.map((s: any) => ({
          ...s,
          data: { ...s.data, blocks: [] },
          media: {}
        })),
        industries: raw.cases.industries, total: raw.cases.items.length, filters: raw.cases.filters
      })
    }
    if (path === '/api/portal/case-filters') {
      return json({ items: [], industries: raw.cases.industries, total: raw.cases.items.length, filters: raw.cases.filters })
    }
    if (path.startsWith('/api/portal/cases/')) {
      const slug = decodeURIComponent(path.slice('/api/portal/cases/'.length))
      const story = raw.cases.items.find((s: any) => s.data.slug === slug)
      return story ? json({ items: [story], industries: raw.cases.industries, total: 1, filters: raw.cases.filters }) : json(null, 404, 404)
    }
    return json(null, 404, 404)
  }
  return { raw, calls, fetch: baseFetch }
}

describe('loadSnapshotFromApi', () => {
  it('enumerates all products, paginated featured content and every case detail, then validates and resolves media', async () => {
    const backend = createFakeBackend()
    const snapshot = await loadSnapshotFromApi(config, { fetch: backend.fetch, generatedAt: GENERATED_AT, concurrency: 3 })
    expect(snapshot.source).toBe('api')
    expect(snapshot.generatedAt).toBe(GENERATED_AT)
    expect(snapshot.products).toHaveLength(4)
    expect(snapshot.products[0]).toMatchObject({
      id: 'nte240',
      image: 'https://api.example.com/api/portal/product-images/hero-uuid',
      images: ['https://api.example.com/api/portal/product-images/hero-uuid', 'https://cdn.example.com/assets/static/uploads/product/side.webp']
    })
    expect(snapshot.products[0]!.detail_images?.common).toEqual(['/images/equipment/nte240.webp'])
    expect(snapshot.featured.zh).toHaveLength(6)
    expect(snapshot.featured.en).toHaveLength(2)
    expect(snapshot.featured.ru).toHaveLength(2)
    expect(snapshot.featured.zh[0]!.cover_image).toBe('https://cdn.example.com/assets/static/uploads/featured/cover.webp')
    expect(snapshot.featured.zh.find(a => a.content_id === 101)!.content).toContain('# 公司动态一')
    const docx = snapshot.featured.zh.find(a => a.content_id === 106)!
    expect(docx.content_type).toBe('docx')
    expect(docx.docx_url).toBe('https://cdn.example.com/assets/static/uploads/featured/sample.docx')
    // 案例列表不带正文块，必须通过详情端点补齐；素材预览来自列表端点。
    const mining = snapshot.cases.items.find(c => c.data.slug === 'mining-fleet')!
    expect(mining.data.blocks.length).toBeGreaterThan(0)
    expect(mining.data.languages.zh!.blocks.b2?.caption).toBe('项目背景')
    expect(mining.media['asset-video-1']).toMatchObject({ video: true, duration: 75 })
    expect(snapshot.cases.filters.industry).toContain('mining')
    // 产品/精选详情都走 no_view=1，不污染阅读量；列表按页取全。
    expect(backend.calls.filter(c => c.includes('/api/featured-content/')).every(c => c.includes('no_view=1'))).toBe(true)
    expect(backend.calls.filter(c => c.startsWith('/api/featured-contents')).length).toBe(3 + 1 + 1)
    expect(backend.calls).toContain('/api/portal/cases/mining-fleet')
  })

  it('fails fast on HTTP, JSON, schema, timeout and detail-enumeration errors', async () => {
    const base = createFakeBackend()
    const withOverride = (override: (url: URL, init?: RequestInit) => Response | Promise<Response> | undefined): typeof fetch => {
      return async (input, init) => {
        const result = override(new URL(String(input)), init)
        if (result) return result
        return base.fetch(input, init)
      }
    }
    await expect(loadSnapshotFromApi(config, { fetch: withOverride(url => url.pathname === '/api/featured-contents' && url.searchParams.get('language') === 'en' ? new Response('boom', { status: 500 }) : undefined), generatedAt: GENERATED_AT }))
      .rejects.toThrow(/HTTP 500.*featured-contents|featured-contents.*HTTP 500/)
    await expect(loadSnapshotFromApi(config, { fetch: withOverride(url => url.pathname === '/api/portal/products' ? new Response('<html>bad</html>', { status: 200 }) : undefined), generatedAt: GENERATED_AT }))
      .rejects.toThrow(SnapshotLoadError)
    const badProduct = withOverride(url => url.pathname === '/api/portal/products' ? json([{ id: 'broken', category: 'drill-rigs', name: { zh: '坏' }, image: '/x.webp' }]) : undefined)
    await expect(loadSnapshotFromApi(config, { fetch: badProduct, generatedAt: GENERATED_AT })).rejects.toThrow(/0\.name\.(en|ru)/)
    const emptyProducts = withOverride(url => url.pathname === '/api/portal/products' ? json([]) : undefined)
    await expect(loadSnapshotFromApi(config, { fetch: emptyProducts, generatedAt: GENERATED_AT })).rejects.toThrow(/no published products/i)
    const missingDetail = withOverride(url => url.pathname === '/api/portal/products/sy75c' ? json(null, 404, 404) : undefined)
    await expect(loadSnapshotFromApi(config, { fetch: missingDetail, generatedAt: GENERATED_AT })).rejects.toThrow(/HTTP 404/)
    const missingCase = withOverride(url => url.pathname === '/api/portal/cases/road-project' ? json(null, 404, 404) : undefined)
    await expect(loadSnapshotFromApi(config, { fetch: missingCase, generatedAt: GENERATED_AT })).rejects.toThrow(/HTTP 404/)
    const hanging: typeof fetch = (_input, init) => new Promise((_resolve, reject) => {
      init?.signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')), { once: true })
    })
    const shortTimeout = parseBuildEnv({ ...process.env, PORTAL_SITE_URL: 'https://www.hrwai.cn', PORTAL_SNAPSHOT_MODE: 'api', PORTAL_API_BASE: 'https://api.example.com', PORTAL_SNAPSHOT_TIMEOUT_MS: '25' })
    await expect(loadSnapshotFromApi(shortTimeout, { fetch: hanging, generatedAt: GENERATED_AT })).rejects.toThrow(/timed out after 25ms/i)
  })

  it('rejects incomplete pagination, duplicate ids, wrong languages and incomplete case collections', async () => {
    const base = createFakeBackend()
    const withOverride = (override: (url: URL) => Response | undefined): typeof fetch => async (input, init) => override(new URL(String(input))) ?? base.fetch(input, init)
    const missingPage = withOverride(url => {
      if (url.pathname === '/api/featured-contents' && url.searchParams.get('language') === 'zh') {
        const page = Number(url.searchParams.get('page'))
        if (page === 1) return json({ items: [], page: 1, pages: 3, total: 6 })
      }
      return undefined
    })
    await expect(loadSnapshotFromApi(config, { fetch: missingPage, generatedAt: GENERATED_AT })).rejects.toThrow(/enumerated 0 of 6|missing featured/i)
    const duplicateAcrossPages = withOverride(url => {
      if (url.pathname === '/api/featured-contents' && url.searchParams.get('language') === 'en') {
        const page = Number(url.searchParams.get('page'))
        return json({ items: [base.raw.featured.en[0]], page, pages: 1, total: 2 })
      }
      return undefined
    })
    await expect(loadSnapshotFromApi(config, { fetch: duplicateAcrossPages, generatedAt: GENERATED_AT })).rejects.toThrow(/enumerated 1 of 2|duplicate featured/i)
    const wrongLanguage = withOverride(url => {
      if (url.pathname === '/api/featured-content/201') return json({ ...base.raw.featured.en[0], language: 'ru' })
      return undefined
    })
    await expect(loadSnapshotFromApi(config, { fetch: wrongLanguage, generatedAt: GENERATED_AT })).rejects.toThrow(/language ru/)
    const twoItemDetail = withOverride(url => {
      if (url.pathname === '/api/portal/cases/mining-fleet') {
        const story = base.raw.cases.items[0]
        return json({ items: [story, story], industries: base.raw.cases.industries, total: 2, filters: base.raw.cases.filters })
      }
      return undefined
    })
    await expect(loadSnapshotFromApi(config, { fetch: twoItemDetail, generatedAt: GENERATED_AT })).rejects.toThrow(/expected exactly 1 item/i)
    const emptyCases = withOverride(url => url.pathname === '/api/portal/cases' ? json({ items: [], industries: [], total: 0, filters: {} }) : undefined)
    await expect(loadSnapshotFromApi(config, { fetch: emptyCases, generatedAt: GENERATED_AT })).rejects.toThrow(/no published cases/i)
  })
})