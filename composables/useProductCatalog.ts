import type { Ref } from 'vue'
import { usePortalProducts, type PortalProduct } from '~/api/portalProducts'
import { productCatalogLabels } from '../src/i18n/copy'
import { usePortalLocale } from '~/composables/usePortalLocale'
import { productCategoryCover, productCategoryHref, productCategorySilhouette } from '../src/catalog/helpers'
import { productCategoryTrail } from '../src/catalog/taxonomy'

export { productCategoryCover, productCategoryHref, productCategorySilhouette }

export interface ProductCatalogScope {
  scope: string
  thumbnails: Record<string, string>
  models: Record<string, PortalProduct[]>
  counts: Record<string, number>
}

export function useProductCatalogCopy() {
  const { locale } = usePortalLocale()
  return computed(() => productCatalogLabels[locale.value])
}

function emptyScope(scope: string): ProductCatalogScope {
  return { scope, thumbnails: {}, models: {}, counts: {} }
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
