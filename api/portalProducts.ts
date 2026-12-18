import { equipment, equipmentImage, type Equipment } from '~/config/equipment'
import { productCategoryContains } from '~/config/productTaxonomy'
import type { PortalLocale } from '~/utils/portalLocale'

export type PortalProduct = Omit<Equipment, 'category'> & {
  category: string
  image: string
  images?: string[]
  description?: string
  model_i18n?: Partial<Record<PortalLocale, string>>
  description_i18n?: Partial<Record<PortalLocale, string>>
}

export interface RichNode {
  type: string
  text?: string
  marks?: { type: string }[]
  content?: RichNode[]
}

export type ProductDetail = PortalProduct & {
  description_rich?: RichNode
  description_rich_i18n?: Partial<Record<PortalLocale, RichNode>>
  detail_images?: Partial<Record<PortalLocale | 'common', string[]>>
}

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
