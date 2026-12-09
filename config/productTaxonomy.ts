import type { PortalLocale } from '~/utils/portalLocale'
import type { EquipmentCategory } from './equipment'
import taxonomy from './product-taxonomy.json'

export const productCategories = taxonomy.categories
const categoriesByKey = new Map(productCategories.map(category => [category.key, category]))
const groupCovers = {
  forklifts: 'large-forklifts',
  'parts-tools': 'forklift-parts',
  construction: 'excavators',
  mining: 'mining-trucks'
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

export const productGroups = productCategoryChildren('').map(category => ({
  ...category,
  cover: groupCovers[category.key as ProductGroup]
}))

export const productCatalogCategories = productCategoryChildren('').flatMap(group =>
  group.key === 'mining' ? [group] : productCategoryChildren(group.key)
)

export function productCategoryName(category: ProductCategory, locale: PortalLocale) {
  return locale === 'zh' ? category.name : category[locale]
}

export function productCategoryTrail(key: string): ProductCategory[] {
  const category = productCategory(key)
  if (!category) return []
  return [...productCategoryTrail(category.parent), category]
}

export function productCategoryContains(parent: string, key: string) {
  return productCategoryTrail(key).some(category => category.key === parent)
}

export function productScopeCount(key: string, counts: Record<string, number>): number {
  return (counts[key] ?? 0) + productCategoryChildren(key)
    .reduce((total, category) => total + productScopeCount(category.key, counts), 0)
}
