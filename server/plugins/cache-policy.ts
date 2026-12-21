import { getRequestURL, getResponseStatus } from 'h3'
import { pageCacheHeaders, pageCacheTtlForPath } from '../../utils/cachePolicy'

// 只在页面成功渲染后写公共缓存头。不要把这些头提前放进 routeRules.headers：
// 它们也会附着在 404/502 上，而 Nitro 的错误处理会覆盖 Cache-Control，边缘专用头却会残留。
export default defineNitroPlugin((nitroApp) => {
  nitroApp.hooks.hook('render:response', (response, { event }) => {
    if (event.method !== 'GET' && event.method !== 'HEAD') return
    const statusCode = response.statusCode ?? getResponseStatus(event)
    if (statusCode !== 200 && statusCode !== 304) return

    const ttl = pageCacheTtlForPath(getRequestURL(event).pathname)
    if (!ttl) return

    const headers = { ...response.headers }
    for (const name of Object.keys(headers)) {
      if (name.toLowerCase() === 'cache-control' || name.toLowerCase() === 'cloudflare-cdn-cache-control') delete headers[name]
    }
    response.headers = { ...headers, ...pageCacheHeaders(ttl) }
  })
})
