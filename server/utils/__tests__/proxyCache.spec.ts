import { describe, expect, it } from 'vitest'
import { enforceProxyNoStore } from '../proxyCache'

describe('代理响应禁止缓存', () => {
  it('移除上游 CDN 缓存头并覆盖为 no-store', () => {
    const removed: string[] = []
    const set: Record<string, string> = {}
    enforceProxyNoStore({
      removeHeader(name) { removed.push(name) },
      setHeader(name, value) { set[name] = value }
    })

    expect(removed).toEqual(['cloudflare-cdn-cache-control', 'cdn-cache-control'])
    expect(set).toEqual({ 'cache-control': 'no-store', 'cloudflare-cdn-cache-control': 'no-store' })
  })
})
