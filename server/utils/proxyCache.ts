// 代理响应禁止进入 Workers Cache：上游的公共缓存头不代表门户自己的缓存策略，
// API 含询盘、阅读量等非幂等请求，/static 的文档与媒体也先保持直通。
export interface MutableProxyResponseHeaders {
  removeHeader(name: string): void
  setHeader(name: string, value: string): void
}

const UPSTREAM_CACHE_HEADERS = ['cloudflare-cdn-cache-control', 'cdn-cache-control'] as const

export function enforceProxyNoStore(headers: MutableProxyResponseHeaders): void {
  for (const name of UPSTREAM_CACHE_HEADERS) headers.removeHeader(name)
  headers.setHeader('cache-control', 'no-store')
  headers.setHeader('cloudflare-cdn-cache-control', 'no-store')
}
