// 构建期静态 JSON 索引：只交付运行期 islands 真正读取的静态文件；站点/后端配置与构建路由清单不随产物发布。
import { caseSummaries, featuredList, productCounts, productCovers } from './derive'
import type { PortalContext } from './runtime'

export interface StaticIndexes {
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
}

export type StaticIndexName = keyof StaticIndexes

export function buildStaticIndexes(context: PortalContext): StaticIndexes {
  const { snapshot } = context
  const cases = caseSummaries(snapshot)
  const base = { version: snapshot.version, generatedAt: snapshot.generatedAt }
  return {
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
    }
  }
}
