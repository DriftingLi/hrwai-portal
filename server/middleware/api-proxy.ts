// 门户后端 API 与公开静态资源代理。SSR/浏览器共用的同源 /api/**、/static/** 经唯一清单
// （server/utils/proxyPolicy.ts）选择后转发到 runtimeConfig.apiInternalBase；其余路径与方法
// 在本地 404，不回源。默认 8 秒超时由 NUXT_API_PROXY_TIMEOUT_MS 覆盖。
// 回源 token（NUXT_API_ORIGIN_TOKEN）只来自部署环境，代理会剥离浏览器伪造的同名头。
import { proxyPortalRequest } from '../utils/portalProxy'
import { isPortalProxyRequest } from '../utils/proxyPolicy'

export default defineEventHandler(async (event) => {
  if (!isPortalProxyRequest(event.node.req.url ?? '')) return
  const config = useRuntimeConfig(event)
  return proxyPortalRequest(event, {
    apiInternalBase: config.apiInternalBase as string,
    apiOriginToken: config.apiOriginToken as string,
    apiProxyTimeoutMs: config.apiProxyTimeoutMs
  })
})
