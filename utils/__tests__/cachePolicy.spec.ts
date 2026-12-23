import { describe, expect, it } from 'vitest'
import {
  CLOUDFLARE_EDGE_CACHE_HEADER,
  NO_STORE_CACHE_HEADERS,
  pageCacheHeaders,
  pageCacheTtlForPath
} from '../cachePolicy'

describe('Cloudflare Workers Cache 页面头', () => {
  it('60 秒页只让边缘新鲜 60 秒，浏览器每次重新验证', () => {
    expect(pageCacheHeaders(60)).toEqual({
      'Cache-Control': 'public, max-age=0',
      'Cloudflare-CDN-Cache-Control': 'public, max-age=60, stale-while-revalidate=300, stale-if-error=86400'
    })
  })

  it('600 秒首页使用 3000 秒 SWR 窗口', () => {
    expect(pageCacheHeaders(600)[CLOUDFLARE_EDGE_CACHE_HEADER]).toBe(
      'public, max-age=600, stale-while-revalidate=3000, stale-if-error=86400'
    )
  })

  it('拒绝无效 TTL，避免生成可被无限缓存的指令', () => {
    for (const seconds of [0, -1, 1.5, Number.NaN]) expect(() => pageCacheHeaders(seconds)).toThrow(RangeError)
  })

  it('不缓存基线同时约束浏览器和 Workers Cache', () => {
    expect(NO_STORE_CACHE_HEADERS).toEqual({
      'Cache-Control': 'no-store',
      'Cloudflare-CDN-Cache-Control': 'no-store'
    })
  })
})

describe('可缓存页面白名单', () => {
  it('三语首页 600 秒', () => {
    for (const path of ['/zh', '/en', '/ru', '/zh/']) {
      expect(pageCacheTtlForPath(path), path).toBe(600)
    }
  })

  it('资讯归档 300 秒', () => {
    for (const path of ['/news', '/news/company', '/en/news', '/ru/news']) {
      expect(pageCacheTtlForPath(path), path).toBe(300)
    }
  })

  it('内容详情及多语言路径 3600 秒，容忍尾斜杠', () => {
    for (const path of ['/content/123', '/en/content/123', '/ru/content/123/', '/content/123/']) {
      expect(pageCacheTtlForPath(path), path).toBe(3600)
    }
  })

  it('产品、解决方案、根路径与其他页面不进入公共缓存', () => {
    for (const path of ['/', '/product/abc', '/products', '/en/products/group/x', '/solutions', '/solutions/forklift', '/cases/demo', '/api/featured-contents', '/newsletter', '/content']) {
      expect(pageCacheTtlForPath(path), path).toBeUndefined()
    }
  })
})
