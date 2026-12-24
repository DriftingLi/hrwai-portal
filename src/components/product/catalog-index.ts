// 构建期静态产品索引（/indexes/products.json）的客户端读取与 scope 派生；不请求任何后端读接口。
import type { PortalProduct } from '../../catalog/types'
import { productCategoryContains, productCategoryTrail } from '../../catalog/taxonomy'
import type { ProductCatalogScope } from '../../snapshot/derive'

export interface ProductsIndexPayload {
  products: PortalProduct[]
  counts: Record<string, number>
  covers: Record<string, string>
}

export function parseProductsIndex(raw: unknown): ProductsIndexPayload {
  if (!raw || typeof raw !== 'object') throw new Error('Invalid products index payload')
  const data = raw as Record<string, unknown>
  if (!Array.isArray(data.products)) throw new Error('Invalid products index payload')
  return {
    products: data.products as PortalProduct[],
    counts: (data.counts as Record<string, number> | undefined) ?? {},
    covers: (data.covers as Record<string, string> | undefined) ?? {}
  }
}

export function buildCatalogScope(products: PortalProduct[], scopeKey: string): ProductCatalogScope {
  const result: ProductCatalogScope = { scope: scopeKey, thumbnails: {}, models: {}, counts: {} }
  for (const product of products) {
    if (!productCategoryContains(scopeKey, product.category)) continue
    (result.models[product.category] ??= []).push(product)
    result.counts[product.category] = (result.counts[product.category] ?? 0) + 1
    if (!product.image) continue
    for (const node of productCategoryTrail(product.category)) result.thumbnails[node.key] ??= product.image
  }
  return result
}

export async function fetchProductsIndex(url: string, fetchImpl: typeof fetch = fetch): Promise<ProductsIndexPayload> {
  const response = await fetchImpl(url, { headers: { Accept: 'application/json' } })
  if (!response.ok) throw new Error(`products index request failed: HTTP ${response.status}`)
  return parseProductsIndex(await response.json())
}
