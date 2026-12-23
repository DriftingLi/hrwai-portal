import { setResponseHeaders } from 'h3'
import type { PortalProduct } from '../../../api/portalProducts'
import { pageCacheHeaders } from '../../../utils/cachePolicy'
import { homeCovers } from '../../utils/homeCatalog'
import { buildProxyHeaders } from '../../utils/originToken'

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event)
  if (!config.public.productCatalog) throw createError({ statusCode: 404 })

  // 只读取固定的公开数据，不转发访客 Cookie、查询参数或鉴权头。
  const options = {
    baseURL: config.apiInternalBase,
    headers: buildProxyHeaders(config.apiOriginToken),
    retry: 0,
    timeout: 4000
  }
  const [counts, covers] = await Promise.all([
    $fetch<{ data: Record<string, number> }>('/api/portal/product-counts', options)
      .then(result => result.data).catch(() => null),
    $fetch<{ data: PortalProduct[] }>('/api/portal/products', options)
      .then(result => homeCovers(result.data)).catch(() => null)
  ])

  // 部分失败仍显示另一项，保留中间件的 no-store，避免缓存降级结果。
  if (counts && covers) setResponseHeaders(event, pageCacheHeaders(600))
  return { counts, covers: covers ?? {} }
})
