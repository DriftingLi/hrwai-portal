// 旧产品分类 query（?category=）兼容解析：只在客户端水合后运行，等价旧 Nuxt 页面的 entry + 302 深链行为。
import { productCatalogCategories, productCategory, productCategoryContains } from '../../catalog/taxonomy'

export type CatalogVariant = 'index' | 'category' | 'group' | 'node'

export interface CatalogQueryEntry {
  primaryKey: string
  branch: string
}

/**
 * 依据页面 variant、legacyScope（group 路由传入 group key，category 路由传入 category key，index 为空）
 * 与旧 `?category=` 值，解析应展示的一级分类以及是否需要跳转到深层节点页。
 */
export function resolveCatalogQuery(variant: CatalogVariant, legacyScope: string, rawFilter: string | null | undefined): CatalogQueryEntry {
  if (variant === 'node') return { primaryKey: '', branch: '' }
  const filter = typeof rawFilter === 'string' ? rawFilter.trim() : ''
  const validFilter = filter && productCategory(filter) ? filter : ''
  const scope = legacyScope || ''
  const requested = validFilter && (!scope || productCategoryContains(scope, validFilter)) ? validFilter : scope
  const primary = productCatalogCategories.find(category => productCategoryContains(category.key, requested))
    ?? productCatalogCategories.find(category => productCategoryContains(scope, category.key))
    ?? productCatalogCategories[0]!
  return {
    primaryKey: primary.key,
    branch: requested !== primary.key && productCategoryContains(primary.key, requested) ? requested : ''
  }
}
