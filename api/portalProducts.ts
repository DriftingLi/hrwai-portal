import { equipment, equipmentImage, type Equipment } from '~/config/equipment'
import { productCategoryContains } from '~/config/productTaxonomy'
import type { PortalLocale } from '~/utils/portalLocale'

export type PortalProduct = Omit<Equipment, 'category'> & {
  category: string
  image: string
  description?: string
  model_i18n?: Partial<Record<PortalLocale, string>>
  description_i18n?: Partial<Record<PortalLocale, string>>
}

type Envelope<T> = { data: T }

export function usePortalProducts() {
  const fetch = useRequestFetch()
  const enabled = useRuntimeConfig().public.productCatalog

  return {
    async list(category?: string): Promise<PortalProduct[]> {
      if (!enabled) {
        return equipment.filter(item => !category || productCategoryContains(category, item.category))
          .map(item => ({ ...item, image: equipmentImage(item.id) }))
      }
      const { data } = await fetch<Envelope<PortalProduct[]>>('/api/portal/products', {
        query: category ? { category, scope: 'subtree' } : undefined
      })
      return data
    },
    async counts(): Promise<Record<string, number>> {
      if (!enabled) {
        const counts: Record<string, number> = {}
        for (const { category } of equipment) counts[category] = (counts[category] ?? 0) + 1
        return counts
      }
      const { data } = await fetch<Envelope<Record<string, number>>>('/api/portal/product-counts')
      return data
    }
  }
}
