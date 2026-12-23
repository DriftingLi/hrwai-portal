// Cloudflare Workers 的边缘缓存策略（服务端与构建配置共用）。
// 页面缓存必须由 Cloudflare 完成：Nitro 的 swr 使用进程内存储，在 Workers 上既不跨 isolate
// 共享，也会随实例回收消失，不能当作站点的共享缓存。

export const CLOUDFLARE_EDGE_CACHE_HEADER = 'Cloudflare-CDN-Cache-Control'

/** 浏览器可以留存副本，但每次复用前都要重新验证；边缘 TTL 另由 CF 专用头控制。 */
export const PAGE_BROWSER_CACHE_CONTROL = 'public, max-age=0'

export const NO_STORE = 'no-store'

export const NO_STORE_CACHE_HEADERS = {
  'Cache-Control': NO_STORE,
  [CLOUDFLARE_EDGE_CACHE_HEADER]: NO_STORE
} as const

/**
 * 将原来的 Nitro SWR 秒数转换为 Workers Cache 指令。
 * - 边缘新鲜 TTL = seconds；过期后先回旧内容并在后台刷新（5 倍 TTL 的窗口）。
 * - 源站错误时最多容忍一天旧页；缺失/异常响应由响应策略插件降级为 no-store。
 * - 不能用 s-maxage / must-revalidate：Cloudflare 会因此关闭边缘 SWR。
 */
export function pageCacheHeaders(seconds: number): Record<string, string> {
  if (!Number.isInteger(seconds) || seconds <= 0) throw new RangeError('cache seconds must be a positive integer')
  const staleWhileRevalidate = seconds * 5
  return {
    'Cache-Control': PAGE_BROWSER_CACHE_CONTROL,
    [CLOUDFLARE_EDGE_CACHE_HEADER]: `public, max-age=${seconds}, stale-while-revalidate=${staleWhileRevalidate}, stale-if-error=86400`
  }
}

/**
 * 可缓存页面使用白名单匹配；未命中或渲染失败一律不写公共缓存头。
 * 路径与既有 routeRules 一致：首页 10 分钟，资讯归档 5 分钟，资讯详情 1 小时。
 */
export function pageCacheTtlForPath(pathname: string): number | undefined {
  const normalized = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname
  if (normalized === '/zh' || normalized === '/en' || normalized === '/ru') return 600
  if (normalized === '/news' || normalized.startsWith('/news/') || normalized === '/en/news' || normalized === '/ru/news') return 300
  if (/^\/(?:en\/|ru\/)?content\//.test(normalized)) return 3600
  return undefined
}
