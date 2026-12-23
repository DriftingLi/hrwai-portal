import type { PortalLocale } from '~/utils/portalLocale'
import type { EquipmentCategory } from './equipment'
import taxonomy from './product-taxonomy.json'

export const productCategories = taxonomy.categories
const categoriesByKey = new Map(productCategories.map(category => [category.key, category]))
const groupCovers = {
  forklifts: 'large-forklifts',
  'parts-tools': 'forklift-parts',
  construction: 'excavators',
  mining: 'drill-rigs'
} satisfies Record<string, EquipmentCategory>

export type ProductCategory = typeof productCategories[number]
export type ProductGroup = keyof typeof groupCovers
export type ProductCategoryNode = ProductCategory & { children: ProductCategoryNode[] }

export function productCategory(key: string) {
  return categoriesByKey.get(key)
}

export function productCategoryChildren(parent: string) {
  return productCategories.filter(category => category.parent === parent)
    .sort((left, right) => left.order - right.order)
}

export function productCategoryTree(parent: string): ProductCategoryNode[] {
  return productCategoryChildren(parent).map(category => ({
    ...category,
    children: productCategoryTree(category.key)
  }))
}

/** parent 之下所有层级的后代分类（不含 parent 本身）。 */
export function productCategoryDescendants(parent: string): ProductCategory[] {
  return productCategoryChildren(parent)
    .flatMap(category => [category, ...productCategoryDescendants(category.key)])
}

export const productGroups = productCategoryChildren('').map(category => ({
  ...category,
  cover: groupCovers[category.key as ProductGroup]
}))

export const productCatalogCategories = productCategoryChildren('').flatMap(group =>
  group.key === 'mining' ? [group] : productCategoryChildren(group.key)
)

/**
 * 由路由参数解析出展示用的一级分类，以及需要跳转到深层页的后代节点。
 * group / category 是路径参数（旧深链），filter 是 ?category= 查询参数。
 */
export function productCatalogEntry(scope: { group?: string, category?: string, filter?: string }) {
  const legacyScope = scope.group || scope.category || ''
  const filter = scope.filter ?? ''
  const requested = filter && (!legacyScope || productCategoryContains(legacyScope, filter))
    ? filter
    : legacyScope
  const primary = productCatalogCategories.find(category => productCategoryContains(category.key, requested))
    ?? productCatalogCategories.find(category => productCategoryContains(scope.group ?? '', category.key))
    ?? productCatalogCategories[0]!
  return {
    primary,
    branch: requested !== primary.key && productCategoryContains(primary.key, requested) ? requested : ''
  }
}

export function productCategoryName(category: ProductCategory, locale: PortalLocale) {
  return locale === 'zh' ? category.name : category[locale]
}

export function productCategoryTrail(key: string): ProductCategory[] {
  const category = productCategory(key)
  if (!category) return []
  return [...productCategoryTrail(category.parent), category]
}

export function productCatalogTrail(key: string): ProductCategory[] {
  const trail = productCategoryTrail(key)
  const start = trail.findIndex(node => productCatalogCategories.some(primary => primary.key === node.key))
  return start === -1 ? [] : trail.slice(start)
}

export function productCategoryContains(parent: string, key: string) {
  return productCategoryTrail(key).some(category => category.key === parent)
}

export function productScopeCount(key: string, counts: Record<string, number>): number {
  return (counts[key] ?? 0) + productCategoryChildren(key)
    .reduce((total, category) => total + productScopeCount(category.key, counts), 0)
}
