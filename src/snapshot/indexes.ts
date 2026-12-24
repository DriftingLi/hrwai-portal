// 构建期静态 JSON 索引：运行期 islands 读静态文件，不再请求任何公开读 API。
import { caseSummaries, featuredList, productCounts, productCovers } from './derive'
import type { PortalContext } from './runtime'
import { enumerateStaticRoutes } from './routes'

export interface SiteIndex {
  version: number
  generatedAt: string
  siteUrl: string
  apiBase: string
  mediaBase: string
  trainingUrl: string
  icp: string
  baiduVerification: string
}

export interface StaticIndexes {
  site: SiteIndex
  products: {
    version: number
    generatedAt: string
    counts: Record<string, number>
    covers: Record<string, string>
    products: PortalContext['snapshot']['products']
  }
  'featured-zh': { version: number; generatedAt: string; locale: 'zh'; items: ReturnType<typeof featuredList> }
  'featured-en': { version: number; generatedAt: string; locale: 'en'; items: ReturnType<typeof featuredList> }
  'featured-ru': { version: number; generatedAt: string; locale: 'ru'; items: ReturnType<typeof featuredList> }
  cases: {
    version: number
    generatedAt: string
    total: number
    items: ReturnType<typeof caseSummaries>
    filters: PortalContext['snapshot']['cases']['filters']
    industries: PortalContext['snapshot']['cases']['industries']
  }
  routes: { version: number; generatedAt: string; routes: ReturnType<typeof enumerateStaticRoutes> }
}

export type StaticIndexName = keyof StaticIndexes

export function buildStaticIndexes(context: PortalContext): StaticIndexes {
  const { config, snapshot } = context
  const cases = caseSummaries(snapshot)
  const base = { version: snapshot.version, generatedAt: snapshot.generatedAt }
  return {
    site: {
      ...base,
      siteUrl: config.siteUrl,
      apiBase: config.apiBase,
      mediaBase: config.mediaBase,
      trainingUrl: config.trainingUrl,
      icp: config.icp,
      baiduVerification: config.baiduVerification
    },
    products: {
      ...base,
      counts: productCounts(snapshot.products),
      covers: productCovers(snapshot.products),
      products: snapshot.products
    },
    'featured-zh': { ...base, locale: 'zh', items: featuredList(snapshot, 'zh') },
    'featured-en': { ...base, locale: 'en', items: featuredList(snapshot, 'en') },
    'featured-ru': { ...base, locale: 'ru', items: featuredList(snapshot, 'ru') },
    cases: {
      ...base,
      total: cases.length,
      items: cases,
      filters: snapshot.cases.filters,
      industries: snapshot.cases.industries
    },
    routes: { ...base, routes: enumerateStaticRoutes(snapshot) }
  }
}