// 从快照枚举当前官网的全部有效静态路由（包含历史分类与旧分组别名页；sitemap 仅收录自身 canonical 的 URL）。
import { equipmentCategoryKeys } from '../catalog/equipment'
import { productCatalogCategories, productCategoryDescendants, productGroups } from '../catalog/taxonomy'
import { featuredArticlePath, featuredCategoryKeys } from '../content/featured'
import { storyURL } from '../content/showcase'
import { solutions } from '../content/solutions'
import {
  archivePaths,
  buybackPaths,
  homePaths,
  portalLocales,
  productCatalogPaths,
  productCategoryPath,
  productGroupPath,
  productNodePath,
  productPath,
  type PortalLocale
} from '../i18n/locale'
import { caseSummaries, compareFeaturedLatest } from './derive'
import type { PortalSnapshot } from './normalize'

export type StaticRoute =
  | { kind: 'buyback'; path: string; locale: PortalLocale }
  | { kind: 'home'; path: string; locale: PortalLocale }
  | { kind: 'news-index'; path: string; locale: PortalLocale }
  | { kind: 'news-category'; path: string; locale: PortalLocale; category: string }
  | { kind: 'article'; path: string; locale: PortalLocale; id: number }
  | { kind: 'product-catalog'; path: string; locale: PortalLocale; variant: 'index' | 'category' | 'group' | 'node'; category?: string; group?: string; primary?: string; node?: string }
  | { kind: 'product-detail'; path: string; locale: PortalLocale; code: string }
  | { kind: 'cases-index'; path: string; locale: PortalLocale }
  | { kind: 'case-detail'; path: string; locale: PortalLocale; slug: string }
  | { kind: 'solutions-index'; path: string; locale: PortalLocale }
  | { kind: 'solution-detail'; path: string; locale: PortalLocale; slug: string }

export function enumerateStaticRoutes(snapshot: PortalSnapshot): StaticRoute[] {
  const routes: StaticRoute[] = []
  for (const locale of portalLocales) {
    routes.push({ kind: 'buyback', path: buybackPaths[locale], locale })
    routes.push({ kind: 'home', path: homePaths[locale], locale })
  }

  for (const locale of portalLocales) {
    routes.push({ kind: 'news-index', path: archivePaths[locale], locale })
  }
  for (const category of featuredCategoryKeys) {
    routes.push({ kind: 'news-category', path: archivePaths.zh + '/' + category, locale: 'zh', category })
  }

  for (const locale of portalLocales) {
    const articles = [...snapshot.featured[locale]].sort(compareFeaturedLatest)
    for (const article of articles) {
      routes.push({ kind: 'article', path: featuredArticlePath(article), locale, id: article.content_id })
    }
  }

  for (const locale of portalLocales) {
    routes.push({ kind: 'product-catalog', path: productCatalogPaths[locale], locale, variant: 'index' })
    const categoryKeys = [...new Set([...equipmentCategoryKeys, ...productCatalogCategories.map(category => category.key)])]
    for (const category of categoryKeys) {
      routes.push({ kind: 'product-catalog', path: productCategoryPath(locale, category), locale, variant: 'category', category })
    }
    for (const group of productGroups) {
      routes.push({ kind: 'product-catalog', path: productGroupPath(locale, group.key), locale, variant: 'group', group: group.key })
    }
    for (const primary of productCatalogCategories) {
      for (const node of productCategoryDescendants(primary.key)) {
        routes.push({ kind: 'product-catalog', path: productNodePath(locale, primary.key, node.key), locale, variant: 'node', primary: primary.key, node: node.key })
      }
    }
  }

  for (const product of snapshot.products) {
    for (const locale of portalLocales) {
      routes.push({ kind: 'product-detail', path: productPath(locale, product.id), locale, code: product.id })
    }
  }

  const cases = caseSummaries(snapshot)
  for (const locale of portalLocales) {
    routes.push({ kind: 'cases-index', path: storyURL(locale, 'case'), locale })
    for (const story of cases) {
      routes.push({ kind: 'case-detail', path: storyURL(locale, 'case', story.data.slug), locale, slug: story.data.slug })
    }
  }

  for (const locale of portalLocales) {
    routes.push({ kind: 'solutions-index', path: storyURL(locale, 'solution'), locale })
    for (const solution of solutions) {
      routes.push({ kind: 'solution-detail', path: storyURL(locale, 'solution', solution.data.slug), locale, slug: solution.data.slug })
    }
  }
  return routes
}
