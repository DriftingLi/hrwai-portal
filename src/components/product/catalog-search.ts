// 构建期静态产品索引上的客户端搜索：按旧目录页语义匹配分类与型号，不发任何读 API。
import type { PortalLocale } from '../../i18n/locale'
import type { PortalProduct } from '../../catalog/types'
import {
  productCatalogCategories,
  productCategories,
  productCategoryName,
  productCategoryTrail,
  type ProductCategory
} from '../../catalog/taxonomy'

export interface CategorySearchEntry {
  category: ProductCategory
  breadcrumb: string
  keywords: string
}

export function normalizeSearchText(value: string): string {
  return value.normalize('NFKC').toLowerCase()
}

export function tokenizeSearch(query: string): string[] {
  return normalizeSearchText(query).trim().split(/\s+/).filter(Boolean)
}

export function matchesSearchTerms(text: string, terms: string[]): boolean {
  const normalized = normalizeSearchText(text)
  return terms.every(term => normalized.includes(term))
}

export function buildCategorySearchIndex(locale: PortalLocale): Map<string, CategorySearchEntry> {
  const index = new Map<string, CategorySearchEntry>()
  for (const category of productCategories) {
    const trail = productCategoryTrail(category.key)
    const start = trail.findIndex(node => productCatalogCategories.some(primary => primary.key === node.key))
    if (start === -1) continue
    const path = trail.slice(start, -1).map(node => productCategoryName(node as ProductCategory, locale))
    index.set(category.key, {
      category,
      breadcrumb: path.join(' / '),
      keywords: [...path, productCategoryName(category as ProductCategory, locale), locale === 'zh' ? ((category as ProductCategory).mall_name ?? '') : ''].join(' ')
    })
  }
  return index
}

export function matchCategories(categoryIndex: Map<string, CategorySearchEntry>, terms: string[], locale: PortalLocale): CategorySearchEntry[] {
  if (!terms.length) return []
  return [...categoryIndex.values()].filter(entry =>
    matchesSearchTerms(productCategoryName(entry.category, locale), terms) ||
    (locale === 'zh' && matchesSearchTerms(entry.category.mall_name ?? '', terms))
  )
}

export function matchProductModels(
  products: PortalProduct[],
  terms: string[],
  categoryIndex: Map<string, CategorySearchEntry>,
  _locale?: PortalLocale
): PortalProduct[] {
  if (!terms.length) return []
  return products.filter(item => {
    const models = [item.model ?? '', ...Object.values(item.model_i18n ?? {})]
    return matchesSearchTerms([
      ...Object.values(item.name), ...models, ...models.map(model => model.replace(/[\s-]+/g, '')),
      categoryIndex.get(item.category)?.keywords ?? ''
    ].join(' '), terms)
  })
}
