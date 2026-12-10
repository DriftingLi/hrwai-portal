import type { Ref } from 'vue'
import { usePortalProducts, type PortalProduct } from '~/api/portalProducts'
import { equipmentCategories, equipmentImage, isEquipmentCategory, type EquipmentCategory } from '~/config/equipment'
import { productCatalogCategories, productCategoryContains, productCategoryTrail } from '~/config/productTaxonomy'
import { usePortalLocale } from '~/composables/usePortalLocale'
import { productCategoryPath, productNodePath, type PortalLocale } from '~/utils/portalLocale'

export interface ProductCatalogScope {
  scope: string
  thumbnails: Record<string, string>
  models: Record<string, PortalProduct[]>
  counts: Record<string, number>
}

const labels = {
  zh: {
    categories: '产品分类', description: '按分类浏览叉车、配件、工程车辆和矿山设备。',
    empty: '该分类暂无产品。', loading: '正在加载产品…', unavailable: '暂时无法加载产品。', retry: '重试',
    search: '搜索产品', searchHint: '搜索分类、产品名称或型号', clearSearch: '清除',
    searchResults: '搜索结果', productResults: '匹配的产品', noResults: '没有找到匹配的分类或产品。',
    subcategories: '细分类', ownProducts: '本级产品', breadcrumb: '面包屑'
  },
  en: {
    categories: 'Equipment categories', description: 'Browse forklifts, parts, construction machinery and mining equipment by category.',
    empty: 'There are no products in this category yet.', loading: 'Loading products…', unavailable: 'Unable to load products.', retry: 'Try again',
    search: 'Search products', searchHint: 'Search by category, product name, or model', clearSearch: 'Clear',
    searchResults: 'Search results', productResults: 'Matching products', noResults: 'No matching categories or products.',
    subcategories: 'Subcategories', ownProducts: 'Products in this category', breadcrumb: 'Breadcrumb'
  },
  ru: {
    categories: 'Категории техники', description: 'Вилочные погрузчики, запчасти, строительная и горная техника по категориям.',
    empty: 'В этой категории пока нет товаров.', loading: 'Загрузка товаров…', unavailable: 'Не удалось загрузить товары.', retry: 'Повторить',
    search: 'Поиск техники', searchHint: 'Категория, название или модель', clearSearch: 'Очистить',
    searchResults: 'Результаты поиска', productResults: 'Найденная техника', noResults: 'Подходящих категорий или товаров нет.',
    subcategories: 'Подкатегории', ownProducts: 'Товары этой категории', breadcrumb: 'Хлебные крошки'
  }
}

export function useProductCatalogCopy() {
  const { locale } = usePortalLocale()
  return computed(() => labels[locale.value])
}

function emptyScope(scope: string): ProductCatalogScope {
  return { scope, thumbnails: {}, models: {}, counts: {} }
}

/** 任意分类的站内路径：一级分类走分类页，其余走深层页。 */
export function productCategoryHref(locale: PortalLocale, key: string) {
  const primary = productCatalogCategories.find(category => productCategoryContains(category.key, key))
  return !primary || primary.key === key
    ? productCategoryPath(locale, key)
    : productNodePath(locale, primary.key, key)
}

/** 分类自带的封面图（仅随站点部署的设备分类有）。 */
export function productCategoryCover(key: string) {
  const cover = isEquipmentCategory(key) ? equipmentCategories[key].cover : null
  return cover ? equipmentImage(cover) : undefined
}

/** 分类树的占位剪影：取 trail 上最近的设备分类祖先。 */
export function productCategorySilhouette(key: string): EquipmentCategory | undefined {
  const match = [...productCategoryTrail(key)].reverse().find(category => isEquipmentCategory(category.key))
  return match?.key as EquipmentCategory | undefined
}

/** 按分类 scope 拉取子树产品，并派生缩略图与各分类计数。 */
export async function useProductCatalogScope(scope: Ref<string>) {
  const catalog = usePortalProducts()
  const { data, error, status, refresh } = await useLazyAsyncData(
    () => 'portal-catalog-' + scope.value,
    async () => {
      const key = scope.value
      const result = emptyScope(key)
      for (const item of await catalog.list(key)) {
        (result.models[item.category] ??= []).push(item)
        result.counts[item.category] = (result.counts[item.category] ?? 0) + 1
        if (!item.image) continue
        for (const node of productCategoryTrail(item.category)) result.thumbnails[node.key] ??= item.image
      }
      return result
    },
    { default: () => emptyScope('') }
  )
  const scoped = computed(() => data.value.scope === scope.value ? data.value : emptyScope(scope.value))
  return { data: scoped, error, status, refresh }
}
