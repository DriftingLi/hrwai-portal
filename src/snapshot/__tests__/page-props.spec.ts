import { describe, expect, it } from 'vitest'
import { buildSeoHead } from '../../seo/head'
import { createPortalContext } from '../runtime'
import { enumerateStaticRoutes } from '../routes'
import {
  buildArticlePageProps,
  buildCaseDetailPageProps,
  buildCasesIndexPageProps,
  buildHomePageProps,
  buildNewsArchivePageProps,
  buildPagePropsForRoute,
  buildProductCatalogPageProps,
  buildProductDetailPageProps,
  buildSolutionDetailPageProps,
  buildSolutionsIndexPageProps
} from '../page-props'

const env = { PORTAL_SITE_URL: 'https://hrwai.cn', PORTAL_SNAPSHOT_MODE: 'fixture' }
const ctx = await createPortalContext(env)
const headOf = (props: { seo: any; site: any }) => buildSeoHead(props.seo, props.site.siteUrl)

describe('home/page props', () => {
  it('derives home data and SEO with hero styles and font preloads', () => {
    const props = buildHomePageProps(ctx, 'zh')
    expect(props.locale).toBe('zh')
    expect(props.site.siteUrl).toBe('https://www.hrwai.cn')
    expect(props.counts['mall-c253']).toBe(1)
    expect(props.covers.excavators).toBe('/images/equipment/sy75c.webp')
    expect(props.featured.map(item => item.content_id)).toEqual([101, 102, 103, 104, 105, 106])
    expect(props.featuredCases.map(item => item.data.slug)).toEqual(['mining-fleet', 'port-project'])
    expect(props.solutions).toHaveLength(8)
    expect(headOf(props)).toMatchObject({
      title: '工程车之家',
      description: '浏览矿山与工程设备，了解公司动态与行业资讯。',
      canonical: 'https://www.hrwai.cn/zh',
      xDefault: 'https://www.hrwai.cn/'
    })
    expect(headOf(props).alternates).toHaveLength(3)
    expect(headOf(props).preloadFonts).toHaveLength(4)
    expect(headOf(props).preloadImages[0]).toMatchObject({ type: 'image/avif', fetchpriority: 'high' })
    expect(headOf(props).openGraph.image).toMatch(/^https:\/\/www\.hrwai\.cn\/images\/hero-b-1672\.webp$/)
    expect(headOf(buildHomePageProps(ctx, 'ru')).preloadFonts).toEqual([])
  })
})

describe('news/article page props', () => {
  it('derives archive pages, categories and breadcrumbs', () => {
    const company = buildNewsArchivePageProps(ctx, 'zh', { category: 'company' })
    expect(company.title).toBe('公司动态')
    expect(company.items.map(item => item.content_id)).toEqual([101, 106])
    expect(headOf(company)).toMatchObject({
      title: '公司动态 | 工程车之家',
      canonical: 'https://www.hrwai.cn/news/company',
      description: '公司动态、行业新闻与产品资讯。'
    })
    expect(headOf(company).alternates).toEqual([
      { hreflang: 'zh-CN', href: 'https://www.hrwai.cn/news/company' }
    ])
    expect(headOf(company).xDefault).toBe('https://www.hrwai.cn/news/company')
    expect(headOf(company).openGraph.image).toBe('https://www.hrwai.cn/images/equipment/nte240.webp')
    const breadcrumb = JSON.parse(headOf(company).jsonLd[0]!)
    expect(breadcrumb['@type']).toBe('BreadcrumbList')
    expect(breadcrumb.itemListElement.map((item: any) => item.name)).toEqual(['工程车之家', '资讯', '公司动态'])
    const root = buildNewsArchivePageProps(ctx, 'zh', {})
    expect(root.title).toBe('资讯')
    expect(headOf(root)).toMatchObject({ canonical: 'https://www.hrwai.cn/news', xDefault: 'https://www.hrwai.cn/news' })
    expect(headOf(root).alternates).toHaveLength(3)
    expect(root.items).toHaveLength(6)
    expect(() => buildNewsArchivePageProps(ctx, 'zh', { category: 'exam' })).toThrow(/category/)
  })

  it('derives article details with structured data and docx handling', () => {
    const props = buildArticlePageProps(ctx, 'zh', 101)!
    expect(props.article.renderedContent).toContain('项目进展')
    expect(props.article.toc).toHaveLength(2)
    expect(props.article.next?.content_id).toBe(102)
    expect(props.article.related.map(item => item.content_id)).toEqual([106])
    expect(headOf(props)).toMatchObject({
      title: '公司动态一 | 工程车之家',
      canonical: 'https://www.hrwai.cn/content/101',
      openGraph: expect.objectContaining({ type: 'article' })
    })
    expect(headOf(props).alternates).toEqual([
      { hreflang: 'zh-CN', href: 'https://www.hrwai.cn/content/101' }
    ])
    expect(headOf(props).xDefault).toBe('https://www.hrwai.cn/content/101')
    expect(headOf(props).openGraph.image).toBe('https://www.hrwai.cn/images/hero-roads-800.webp')
    const ld = JSON.parse(headOf(props).jsonLd[0]!)
    expect(ld).toMatchObject({ '@type': 'Article', headline: '公司动态一', inLanguage: 'zh-CN' })
    expect(ld.publisher.logo).toBe('https://www.hrwai.cn/images/hrwai-logo.png')
    expect(props.isDocx).toBe(false)
    const docx = buildArticlePageProps(ctx, 'zh', 106)!
    expect(docx.isDocx).toBe(true)
    expect(docx.article.renderedContent).toBe('')
    expect(buildArticlePageProps(ctx, 'en', 101)).toBeUndefined()
    expect(buildArticlePageProps(ctx, 'zh', 999)).toBeUndefined()
    const enArticle = buildArticlePageProps(ctx, 'en', 201)!
    expect(headOf(enArticle).alternates).toEqual([
      { hreflang: 'en', href: 'https://www.hrwai.cn/en/content/201' }
    ])
    expect(headOf(enArticle).xDefault).toBe('https://www.hrwai.cn/en/content/201')
  })
})

describe('product page props', () => {
  it('derives catalog category, node, index and group variants', () => {
    const category = buildProductCatalogPageProps(ctx, 'zh', { variant: 'category', category: 'excavators' })
    expect(category).toMatchObject({ activeKey: 'excavators', title: '挖掘机', isCategoryPage: true })
    expect(category.scopeData.models['mall-c253']!.map(p => p.id)).toEqual(['sy75c'])
    expect(category.ownModels).toEqual([])
    expect(category.children.map(child => child.key)).toContain('mall-c253')
    expect(headOf(category)).toMatchObject({ title: '挖掘机 | 工程车之家', canonical: 'https://www.hrwai.cn/products/excavators', xDefault: 'https://www.hrwai.cn/products/excavators' })
    expect(headOf(category).alternates).toHaveLength(3)
    expect(JSON.parse(headOf(category).jsonLd[0]!).itemListElement.map((i: any) => i.name)).toEqual(['工程车之家', '产品', '挖掘机'])
    const node = buildProductCatalogPageProps(ctx, 'zh', { variant: 'node', primary: 'excavators', node: 'mall-c253' })
    expect(node).toMatchObject({ activeKey: 'excavators', title: '燃油小挖', isCategoryPage: true })
    expect(node.ownModels.map(p => p.id)).toEqual(['sy75c'])
    expect(headOf(node).canonical).toBe('https://www.hrwai.cn/products/excavators/mall-c253')
    expect(headOf(node).title).toBe('燃油小挖 | 工程车之家')
    expect(JSON.parse(headOf(node).jsonLd[0]!).itemListElement.map((i: any) => i.name)).toEqual(['工程车之家', '产品', '挖掘机', '燃油小挖'])
    const index = buildProductCatalogPageProps(ctx, 'zh', { variant: 'index' })
    expect(index).toMatchObject({ title: '产品', isCategoryPage: false })
    expect(headOf(index)).toMatchObject({ title: '产品 | 工程车之家', canonical: 'https://www.hrwai.cn/products', xDefault: 'https://www.hrwai.cn/products' })
    expect(headOf(index).alternates).toHaveLength(3)
    const group = buildProductCatalogPageProps(ctx, 'zh', { variant: 'group', group: 'forklifts' })
    expect(group.activeKey).toBe('large-forklifts')
    expect(group.scopeData.counts).toBeDefined()
    expect(() => buildProductCatalogPageProps(ctx, 'zh', { variant: 'node', primary: 'excavators', node: 'mall-c93' })).toThrow(/category/i)
  })

  it('derives product details with localized rich text, breadcrumbs, Product JSON-LD and related cases', () => {
    const props = buildProductDetailPageProps(ctx, 'zh', 'nte240')!
    expect(props).toMatchObject({
      code: 'nte240',
      title: '电传动矿用自卸车 · NTE240',
      name: '电传动矿用自卸车',
      model: 'NTE240'
    })
    expect(props.rich?.type).toBe('doc')
    expect(props.gallery).toEqual(['/images/equipment/nte240.webp', '/images/hero-a-800.webp'])
    expect(props.detailImages).toEqual(['/images/equipment/nte240.webp'])
    expect(headOf(props)).toMatchObject({ title: '电传动矿用自卸车 · NTE240 | 工程车之家', canonical: 'https://www.hrwai.cn/product/nte240', xDefault: 'https://www.hrwai.cn/en/product/nte240' })
    expect(headOf(props).openGraph.image).toBe('https://www.hrwai.cn/images/equipment/nte240.webp')
    const productLd = JSON.parse(headOf(props).jsonLd[0]!)
    expect(productLd).toMatchObject({ '@type': 'Product', sku: 'nte240', model: 'NTE240', category: '矿用自卸车' })
    expect(productLd).not.toHaveProperty('offers')
    const breadcrumb = JSON.parse(headOf(props).jsonLd[1]!)
    expect(breadcrumb.itemListElement.map((i: any) => i.name)).toEqual(['工程车之家', '产品', '专用车辆', '矿用自卸车', '电传动矿用自卸车 · NTE240'])
    expect(props.relatedCases.map(item => item.data.slug)).toEqual(['mining-fleet'])
    const en = buildProductDetailPageProps(ctx, 'en', 'sy75c')!
    expect(en.title).toBe('Compact Hydraulic Excavator · SY75C')
    expect(headOf(en).jsonLd).toHaveLength(2)
    expect(buildProductDetailPageProps(ctx, 'zh', 'missing')).toBeUndefined()
  })
})

describe('cases/solutions page props', () => {
  it('derives case index/detail props with media URLs and graph structured data', () => {
    const index = buildCasesIndexPageProps(ctx, 'zh')
    expect(index.items).toHaveLength(3)
    expect(index.title).toBe('客户案例')
    expect(headOf(index)).toMatchObject({ title: '客户案例 | 工程车之家', canonical: 'https://www.hrwai.cn/cases', xDefault: 'https://www.hrwai.cn/cases' })
    expect(headOf(index).alternates).toHaveLength(3)
    expect(headOf(index).openGraph.image).toBe('https://www.hrwai.cn/images/case-nav/cases-hero.webp')
    expect(index.filters.industry).toContain('mining')
    const detail = buildCaseDetailPageProps(ctx, 'zh', 'mining-fleet')!
    expect(detail.title).toBe('智利露天矿车队交付')
    expect(headOf(detail).title).toBe('智利露天矿车队交付 — seo | 工程车之家')
    expect(headOf(detail).canonical).toBe('https://www.hrwai.cn/cases/mining-fleet')
    expect(headOf(detail).alternates).toHaveLength(3)
    expect(headOf(detail).openGraph.image).toBe('https://www.hrwai.cn/api/portal/media/asset-case-1/detail.jpg')
    expect(detail.coverUrl).toBe('/api/portal/media/asset-case-1/detail.jpg')
    const graph = JSON.parse(headOf(detail).jsonLd[0]!)['@graph'] as any[]
    expect(graph.map(item => item['@type'])).toEqual(['Article', 'BreadcrumbList', 'VideoObject'])
    expect(graph[2].thumbnailUrl).toBe('https://www.hrwai.cn/api/portal/media/asset-video-1/thumb.jpg')
    const breadcrumb = graph.find(item => item['@type'] === 'BreadcrumbList')!
    expect(breadcrumb.itemListElement.map((item: any) => item.item)).toEqual([
      'https://www.hrwai.cn/zh',
      'https://www.hrwai.cn/cases',
      'https://www.hrwai.cn/cases/mining-fleet'
    ])
    for (const locale of ['en', 'ru'] as const) {
      const localized = buildCaseDetailPageProps(ctx, locale, 'mining-fleet')!
      const localizedGraph = JSON.parse(headOf(localized).jsonLd[0]!)['@graph'] as any[]
      const localizedBreadcrumb = localizedGraph.find(item => item['@type'] === 'BreadcrumbList')!
      expect(localizedBreadcrumb.itemListElement.map((item: any) => item.item)).toEqual([
        `https://www.hrwai.cn/${locale}`,
        `https://www.hrwai.cn/${locale}/cases`,
        `https://www.hrwai.cn/${locale}/cases/mining-fleet`
      ])
    }
    expect(detail.relatedSolutions.map(item => item.code)).toContain('mining')
    expect(buildCaseDetailPageProps(ctx, 'zh', 'missing')).toBeUndefined()
    expect(buildCaseDetailPageProps(ctx, 'en', 'road-project')!.title).toBe('Kenya Road Project')
  })

  it('derives static solution index/detail props and related cases', () => {
    const index = buildSolutionsIndexPageProps(ctx, 'zh')
    expect(index.items).toHaveLength(8)
    expect(index.title).toBe('行业解决方案')
    expect(headOf(index)).toMatchObject({ title: '行业解决方案 | 工程车之家', canonical: 'https://www.hrwai.cn/solutions', xDefault: 'https://www.hrwai.cn/solutions' })
    expect(headOf(index).openGraph.image).toBe('https://www.hrwai.cn/images/solutions/roads.webp')
    const detail = buildSolutionDetailPageProps(ctx, 'zh', 'mining')!
    expect(detail.title).toBe('矿山开采')
    expect(headOf(detail).title).toBe('矿山开采 | 工程车之家')
    expect(headOf(detail).canonical).toBe('https://www.hrwai.cn/solutions/mining')
    expect(headOf(detail).openGraph.image).toBe('https://www.hrwai.cn/images/solutions/mining.webp')
    expect(detail.relatedCases.map(item => item.data.slug)).toEqual(['mining-fleet'])
    const graph = JSON.parse(headOf(detail).jsonLd[0]!)['@graph'] as any[]
    expect(graph.map(item => item['@type'])).toEqual(['Article', 'BreadcrumbList'])
    const breadcrumb = graph.find(item => item['@type'] === 'BreadcrumbList')!
    expect(breadcrumb.itemListElement.map((item: any) => item.item)).toEqual([
      'https://www.hrwai.cn/zh',
      'https://www.hrwai.cn/solutions',
      'https://www.hrwai.cn/solutions/mining'
    ])
    const en = buildSolutionDetailPageProps(ctx, 'en', 'mining')!
    const enBreadcrumb = (JSON.parse(headOf(en).jsonLd[0]!)['@graph'] as any[]).find(item => item['@type'] === 'BreadcrumbList')!
    expect(enBreadcrumb.itemListElement.map((item: any) => item.item)).toEqual([
      'https://www.hrwai.cn/en',
      'https://www.hrwai.cn/en/solutions',
      'https://www.hrwai.cn/en/solutions/mining'
    ])
    const ru = buildSolutionDetailPageProps(ctx, 'ru', 'roads')!
    expect(headOf(ru).canonical).toBe('https://www.hrwai.cn/ru/solutions/roads')
    const ruBreadcrumb = (JSON.parse(headOf(ru).jsonLd[0]!)['@graph'] as any[]).find(item => item['@type'] === 'BreadcrumbList')!
    expect(ruBreadcrumb.itemListElement.map((item: any) => item.item)).toEqual([
      'https://www.hrwai.cn/ru',
      'https://www.hrwai.cn/ru/solutions',
      'https://www.hrwai.cn/ru/solutions/roads'
    ])
    expect(buildSolutionDetailPageProps(ctx, 'zh', 'missing')).toBeUndefined()
  })

  it('produces defined, locale-matching props for every enumerated static route', () => {
    const routes = enumerateStaticRoutes(ctx.snapshot)
    for (const route of routes) {
      const props = buildPagePropsForRoute(ctx, route)
      expect(props, route.path).toBeDefined()
      expect(props!.locale).toBe(route.locale)
    }
  })

  it('gives every indexable static route canonical, index,follow robots and only real reciprocal hreflang/x-default targets', () => {
    const routes = enumerateStaticRoutes(ctx.snapshot)
    const heads = new Map<string, ReturnType<typeof headOf>>()
    for (const route of routes) {
      const props = buildPagePropsForRoute(ctx, route)!
      heads.set(route.path, headOf(props))
    }
    const existing = new Set([...heads.keys(), '/'])
    for (const [path, head] of heads) {
      const canonicalPath = new URL(head.canonical).pathname
      expect(existing.has(canonicalPath), path + ' canonical ' + canonicalPath).toBe(true)
      if (canonicalPath !== path) {
        // 历史分类/旧分组别名仍生成静态页，但 canonical 合并到对应一级分类页。
        const route = routes.find(item => item.path === path)!
        expect(route.kind, path).toBe('product-catalog')
        expect(route.kind === 'product-catalog' ? ['category', 'group'] : [], path).toContain(route.kind === 'product-catalog' ? route.variant : '')
      }
      expect(head.robots, path).toBe('index,follow')
      expect(head.alternates.length, path).toBeGreaterThan(0)
      expect(head.alternates.some(alt => alt.href === head.canonical), path).toBe(true)
      expect(head.xDefault, path).toBeTruthy()
      expect(existing.has(new URL(head.xDefault!).pathname), path + ' x-default').toBe(true)
      for (const alternate of head.alternates) {
        const targetPath = new URL(alternate.href).pathname
        expect(existing.has(targetPath), `${path} -> ${alternate.hreflang} ${targetPath}`).toBe(true)
        const target = heads.get(targetPath)
        expect(target, path + ' -> ' + targetPath).toBeDefined()
        expect(target!.alternates.some(alt => alt.href === head.canonical), `${path} <-> ${targetPath}`).toBe(true)
      }
    }
    // 只有确实拥有跨语言对应页的页面声明三语成组；不存在的 en/ru 分类页与文章翻译不会被伪造。
    expect(heads.get('/zh')!.alternates).toHaveLength(3)
    expect(heads.get('/news/company')!.alternates).toHaveLength(1)
    expect(heads.get('/content/101')!.alternates).toHaveLength(1)
    expect(heads.get('/en/content/201')!.alternates.map(alt => alt.hreflang)).toEqual(['en'])
    expect(heads.get('/products/drill-rigs')!.canonical).toBe('https://www.hrwai.cn/products/mining')
  })
})
