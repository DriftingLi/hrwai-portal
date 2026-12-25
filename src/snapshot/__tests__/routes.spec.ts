import { describe, expect, it } from 'vitest'
import { parseBuildEnv } from '../../config/env'
import { STATIC_URLS } from '../../seo/static-urls'
import { buildSitemapEntries, renderSitemapXml, sitemapPaths } from '../../seo/sitemap'
import { createPortalContext } from '../runtime'
import { buildPagePropsForRoute } from '../page-props'
import { loadFixtureSnapshot } from '../fixture'
import { enumerateStaticRoutes } from '../routes'
import { buildStaticIndexes } from '../indexes'

const env = { PORTAL_SITE_URL: 'https://hrwai.cn', PORTAL_SNAPSHOT_MODE: 'fixture' }
const config = parseBuildEnv(env)
const snapshot = loadFixtureSnapshot(config)
const routes = enumerateStaticRoutes(snapshot)
const paths = routes.map(route => route.path)

describe('enumerateStaticRoutes', () => {
  it('enumerates every trilingual page family from the snapshot and static solution config', () => {
    expect(paths).toEqual(expect.arrayContaining([
      '/zh', '/en', '/ru',
      '/news', '/en/news', '/ru/news', '/news/company', '/news/industry', '/news/product', '/news/news',
      '/content/101', '/content/106', '/en/content/201', '/ru/content/301',
      '/products', '/en/products', '/ru/products', '/products/excavators', '/products/group/forklifts',
      '/products/mining', '/en/products/mining', '/ru/products/mining',
      '/products/excavators/mall-c253', '/products/specialty-trucks/mining-trucks',
      '/product/nte240', '/en/product/sy75c', '/ru/product/zgyx-420ta-1',
      '/cases', '/en/cases', '/ru/cases', '/cases/mining-fleet', '/ru/cases/port-project',
      '/solutions', '/en/solutions', '/ru/solutions', '/solutions/mining', '/ru/solutions/roads'
    ]))
    expect(paths).not.toContain('/news/exam')
    expect(paths).not.toContain('/news/notice')
    expect(paths).not.toContain('/products/group/forklifts/mall-c17')
    expect(paths).not.toContain('/product/missing')
    expect(new Set(paths).size).toBe(paths.length)
  })

  it('covers every previous static sitemap URL and every dynamic detail route', () => {
    for (const url of STATIC_URLS) expect(paths).toContain(url.loc)
    expect(routes.filter(route => route.kind === 'product-detail')).toHaveLength(snapshot.products.length * 3)
    expect(routes.filter(route => route.kind === 'case-detail')).toHaveLength(snapshot.cases.items.length * 3)
    expect(routes.filter(route => route.kind === 'article')).toHaveLength(snapshot.featured.zh.length + snapshot.featured.en.length + snapshot.featured.ru.length)
    expect(routes.find(route => route.path === '/products/excavators/mall-c253')).toMatchObject({ kind: 'product-catalog', variant: 'node', locale: 'zh', primary: 'excavators', node: 'mall-c253' })
    expect(routes.find(route => route.path === '/en/content/201')).toMatchObject({ kind: 'article', locale: 'en', id: 201 })
  })
})

describe('sitemap data source', () => {
  it('builds absolute entries from the same snapshot with product/article/case/solution URLs', () => {
    const relative = sitemapPaths(snapshot)
    expect(relative.some(entry => entry.path === '/')).toBe(false)
    expect(new Set(relative.map(entry => entry.path)).size).toBe(relative.length)
    const entries = buildSitemapEntries(snapshot, 'https://hrwai.cn')
    const locs = entries.map(entry => entry.loc)
    expect(locs).toEqual(expect.arrayContaining([
      'https://www.hrwai.cn/zh',
      'https://www.hrwai.cn/products/excavators/mall-c253',
      'https://www.hrwai.cn/product/nte240',
      'https://www.hrwai.cn/ru/product/zgyx-420ta-1',
      'https://www.hrwai.cn/content/101',
      'https://www.hrwai.cn/en/content/201',
      'https://www.hrwai.cn/cases/mining-fleet',
      'https://www.hrwai.cn/en/solutions/mining'
    ]))
    expect(entries.find(entry => entry.loc === 'https://www.hrwai.cn/content/101')?.lastmod).toBe('2026-01-10')
    expect(entries.find(entry => entry.loc === 'https://www.hrwai.cn/cases/mining-fleet')?.lastmod).toBe('2026-01-05')
    const xml = renderSitemapXml([{ loc: 'https://www.hrwai.cn/?a=1&b=2', lastmod: '2026-01-01' }])
    expect(xml).toContain('<?xml version="1.0" encoding="UTF-8"?>')
    expect(xml).toContain('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">')
    expect(xml).toContain('<loc>https://www.hrwai.cn/?a=1&amp;b=2</loc>')
    expect(xml).toContain('<lastmod>2026-01-01</lastmod>')
  })

  it('excludes legacy product category/group aliases from sitemap while keeping canonical URLs', () => {
    const relativePaths = sitemapPaths(snapshot).map(entry => entry.path)
    const locs = buildSitemapEntries(snapshot, 'https://hrwai.cn').map(entry => entry.loc)
    for (const alias of ['/products/drill-rigs', '/products/group/parts-tools', '/products/group/forklifts']) {
      for (const path of [alias, `/en${alias}`, `/ru${alias}`]) {
        expect(relativePaths).not.toContain(path)
        expect(locs).not.toContain(`https://www.hrwai.cn${path}`)
      }
    }
    expect(relativePaths).toEqual(expect.arrayContaining([
      '/products', '/en/products', '/ru/products',
      '/products/mining', '/en/products/mining', '/ru/products/mining',
      '/products/excavators', '/products/excavators/mall-c253',
      '/product/nte240', '/en/product/sy75c',
      '/cases', '/cases/mining-fleet', '/en/cases',
      '/solutions', '/solutions/mining', '/en/solutions/mining', '/ru/solutions/roads'
    ]))
  })

  it('resolves every sitemap path to a route whose page canonical equals that path itself', async () => {
    const context = await createPortalContext(env)
    const routeByPath = new Map(routes.map(route => [route.path, route]))
    for (const entry of sitemapPaths(snapshot)) {
      const route = routeByPath.get(entry.path)
      expect(route, entry.path).toBeDefined()
      const props = buildPagePropsForRoute(context, route!)
      expect(props, entry.path).toBeDefined()
      expect(props!.seo.canonicalPath, entry.path).toBe(entry.path)
    }
  })
})

describe('buildStaticIndexes', () => {
  it('emits only runtime query indexes and never exposes build config or a route manifest', async () => {
    const context = await createPortalContext(env)
    const indexes = buildStaticIndexes(context)
    expect(Object.keys(indexes)).toEqual(['products', 'featured-zh', 'featured-en', 'featured-ru', 'cases'])
    const serialized = JSON.stringify(indexes)
    for (const key of ['apiBase', 'mediaBase', 'baiduVerification', 'siteUrl', 'routes']) {
      expect(serialized, key).not.toContain('"' + key + '"')
    }
    expect(indexes.products.products).toHaveLength(4)
    expect(indexes.products.counts['mall-c253']).toBe(1)
    expect(indexes.products.covers.excavators).toBe('/images/equipment/sy75c.webp')
    expect(indexes['featured-zh'].items.map(item => item.content_id)).toEqual([101, 102, 103, 104, 105, 106])
    expect(indexes['featured-zh'].items[0]).not.toHaveProperty('content')
    expect(indexes['featured-en'].items).toHaveLength(2)
    expect(indexes.cases.total).toBe(3)
    expect(indexes.cases.items[0]!.data.blocks).toEqual([])
    expect(indexes.cases.filters.industry).toContain('mining')
    expect(indexes.cases.industries.map(item => item.id)).toContain('roads')
    // 必须可 JSON 序列化为静态文件
    expect(JSON.parse(JSON.stringify(indexes)).cases.total).toBe(3)
  })
})
