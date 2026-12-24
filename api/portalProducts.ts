import { equipment, equipmentImage } from '../src/catalog/equipment'
import { productCategoryContains } from '../src/catalog/taxonomy'
import type { ProductDetail, PortalProduct, RichDocument, RichNode } from '../src/catalog/types'

export type { ProductDetail, PortalProduct, RichDocument, RichNode } from '../src/catalog/types'

type Envelope<T> = { data: T }

/** 随站点部署的清单：产品按细分类（subcategory）归档，缺省时回落到所属大类。 */
function staticProducts(): PortalProduct[] {
  return equipment.map(item => ({
    ...item,
    category: item.subcategory ?? item.category,
    image: equipmentImage(item.id)
  }))
}

export function usePortalProducts() {
  const fetch = useRequestFetch()
  const enabled = useRuntimeConfig().public.productCatalog

  return {
    async list(category?: string): Promise<PortalProduct[]> {
      if (!enabled) {
        return staticProducts().filter(item => !category || productCategoryContains(category, item.category))
      }
      const { data } = await fetch<Envelope<PortalProduct[]>>('/api/portal/products', {
        query: category ? { category, scope: 'subtree' } : undefined
      })
      return data
    },
    async detail(code: string): Promise<ProductDetail> {
      if (enabled) {
        const { data } = await fetch<Envelope<ProductDetail>>('/api/portal/products/' + encodeURIComponent(code))
        return data
      }
      const item = staticProducts().find(product => product.id === code)
      if (!item) throw createError({ statusCode: 404, statusMessage: 'Product not found' })
      return item
    },
    async counts(): Promise<Record<string, number>> {
      if (!enabled) {
        const counts: Record<string, number> = {}
        for (const { category } of staticProducts()) counts[category] = (counts[category] ?? 0) + 1
        return counts
      }
      const { data } = await fetch<Envelope<Record<string, number>>>('/api/portal/product-counts')
      return data
    }
  }
}
