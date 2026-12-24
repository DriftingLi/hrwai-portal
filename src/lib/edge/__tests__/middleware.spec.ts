import { describe, expect, it, vi } from 'vitest'
import { config, middleware } from '../../../../middleware'

const ORIGIN = 'https://www.hrwai.cn'

function passThrough() {
  return new Response('next-handler', { status: 200, headers: { 'x-next': '1' } })
}

function call(path: string, options: {
  method?: string
  headers?: Record<string, string>
  geo?: { countryCodeAlpha2?: string }
} = {}) {
  const next = vi.fn(passThrough)
  return middleware({
    request: new Request(ORIGIN + path, { method: options.method ?? 'GET', ...(options.headers ? { headers: options.headers } : {}) }),
    geo: options.geo,
    next
  } as never)
}

describe('root middleware locale negotiation', () => {
  it('302s GET / to the negotiated locale home and preserves the query string', async () => {
    const cases: Array<{ path: string; headers?: Record<string, string>; geo?: { countryCodeAlpha2?: string }; location: string }> = [
      { path: '/?ref=trade-show', geo: { countryCodeAlpha2: 'CN' }, location: '/zh?ref=trade-show' },
      { path: '/?ref=trade-show', geo: { countryCodeAlpha2: 'US' }, location: '/en?ref=trade-show' },
      { path: '/?ref=trade-show', geo: { countryCodeAlpha2: 'RU' }, location: '/ru?ref=trade-show' },
      { path: '/', headers: { Cookie: 'theme=dark; portal_locale=zh' }, geo: { countryCodeAlpha2: 'US' }, location: '/zh' },
      { path: '/', headers: { 'Accept-Language': 'ru-RU, zh-CN;q=0.6, en-US;q=0.9' }, geo: { countryCodeAlpha2: 'CN' }, location: '/ru' },
      { path: '/', headers: { Cookie: 'portal_locale=ru' }, geo: { countryCodeAlpha2: 'CN' }, location: '/ru' },
      { path: '/', location: '/en' }
    ]
    for (const item of cases) {
      const response = await call(item.path, { headers: item.headers, geo: item.geo })
      expect(response, item.path).toBeInstanceOf(Response)
      expect(response!.status).toBe(302)
      expect(response!.headers.get('location')).toBe(item.location)
      expect(response!.headers.get('cache-control')).toBe('private, no-store')
      expect(response!.headers.get('vary')).toContain('Accept-Language')
      expect(response!.headers.get('vary')).toContain('Cookie')
    }
  })

  it('also 302s HEAD / and leaves non-GET/HEAD methods to next()', async () => {
    let next = vi.fn(passThrough)
    const head = await middleware({ request: new Request(ORIGIN + '/', { method: 'HEAD' }), geo: { countryCodeAlpha2: 'RU' }, next })
    expect(head.status).toBe(302)
    expect(head.headers.get('location')).toBe('/ru')
    expect(next).not.toHaveBeenCalled()

    next = vi.fn(passThrough)
    const post = (await middleware({ request: new Request(ORIGIN + '/', { method: 'POST' }), next })) as Response
    expect(post.status).toBe(200)
    expect(post.headers.get('x-next')).toBe('1')
    expect(next).toHaveBeenCalledOnce()
  })

  it('lets explicit locale and non-legacy URLs pass through untouched', async () => {
    for (const path of ['/en/news', '/zh', '/content/123', '/products/excavators?category=mall-c152', '/products?category=mall-c151', '/api/portal/inquiries']) {
      const next = vi.fn(passThrough)
      const response = await middleware({
        request: new Request(ORIGIN + path, { headers: { Cookie: 'portal_locale=ru', 'Accept-Language': 'zh-CN' } }),
        geo: { countryCodeAlpha2: 'CN' },
        next
      })
      expect(next, path).toHaveBeenCalledOnce()
      expect((response as Response).status, path).toBe(200)
      expect((response as Response).headers.get('location'), path).toBeNull()
    }
  })
})

describe('legacy query product filter redirects in middleware', () => {
  const cases: Array<[string, string]> = [
    ['/products?category=mall-c152', '/products/attachments-accessories/mall-c151'],
    ['/products/attachments-accessories?category=mall-c152', '/products/attachments-accessories/mall-c151'],
    ['/products/group/parts-tools?category=mall-c152', '/products/attachments-accessories/mall-c151'],
    ['/en/products?category=mall-c152', '/en/products/attachments-accessories/mall-c151'],
    ['/en/products/attachments-accessories?category=mall-c152', '/en/products/attachments-accessories/mall-c151'],
    ['/en/products/group/parts-tools?category=mall-c152', '/en/products/attachments-accessories/mall-c151'],
    ['/ru/products?category=mall-c152', '/ru/products/attachments-accessories/mall-c151'],
    ['/ru/products/attachments-accessories?category=mall-c152', '/ru/products/attachments-accessories/mall-c151'],
    ['/ru/products/group/parts-tools?category=mall-c152', '/ru/products/attachments-accessories/mall-c151'],
    ['/products/?category=mall-c152', '/products/attachments-accessories/mall-c151'],
    ['/en/products/attachments-accessories/?category=mall-c152', '/en/products/attachments-accessories/mall-c151']
  ]

  it('301s the merged mall-c152 filter on the three legacy catalog paths in every locale', async () => {
    for (const [path, location] of cases) {
      const next = vi.fn(passThrough)
      const response = await middleware({ request: new Request(ORIGIN + path), next })
      expect(response, path).toBeInstanceOf(Response)
      expect(response!.status, path).toBe(301)
      expect(response!.headers.get('location'), path).toBe(location)
      expect(next, path).not.toHaveBeenCalled()
    }
  })

  it('preserves unrelated query parameters and drops category', async () => {
    let response = await call('/products?category=mall-c152&page=2&sort=hot')
    expect(response!.status).toBe(301)
    expect(response!.headers.get('location')).toBe('/products/attachments-accessories/mall-c151?page=2&sort=hot')

    response = await call('/en/products/group/parts-tools?utm_source=x&category=mall-c152&page=3')
    expect(response!.status).toBe(301)
    expect(response!.headers.get('location')).toBe('/en/products/attachments-accessories/mall-c151?utm_source=x&page=3')

    response = await call('/ru/products?category=mall-c152&category=mall-c151')
    expect(response).toBeInstanceOf(Response)
    expect(response!.status).toBe(200)
  })

  it('does not intercept non-GET/HEAD requests or other category values', async () => {
    for (const method of ['POST', 'PUT', 'DELETE']) {
      const next = vi.fn(passThrough)
      const response = (await middleware({ request: new Request(ORIGIN + '/products?category=mall-c152', { method }), next })) as Response
      expect(response.status).toBe(200)
      expect(next).toHaveBeenCalledOnce()
    }
    const next = vi.fn(passThrough)
    await middleware({ request: new Request(ORIGIN + '/products?category=mall-c151'), next })
    expect(next).toHaveBeenCalledOnce()
  })
})

describe('EdgeOne middleware matcher', () => {
  it('is a narrow allowlist for / and the legacy query-filter paths only', () => {
    const matcher = Array.isArray(config.matcher) ? config.matcher : [config.matcher]
    const expected = [
      '/',
      '/products', '/products/',
      '/products/attachments-accessories', '/products/attachments-accessories/',
      '/products/group/parts-tools', '/products/group/parts-tools/',
      '/en/products', '/en/products/',
      '/en/products/attachments-accessories', '/en/products/attachments-accessories/',
      '/en/products/group/parts-tools', '/en/products/group/parts-tools/',
      '/ru/products', '/ru/products/',
      '/ru/products/attachments-accessories', '/ru/products/attachments-accessories/',
      '/ru/products/group/parts-tools', '/ru/products/group/parts-tools/'
    ]
    expect([...matcher].sort()).toEqual([...expected].sort())
    for (const pattern of matcher) {
      expect(pattern).not.toContain('*')
      expect(pattern).not.toContain(':')
    }
    for (const outOfScope of ['/products/excavators', '/products/attachments-accessories/mall-c152', '/content/123', '/api/portal/inquiries', '/admin']) {
      expect(matcher).not.toContain(outOfScope)
    }
  })
})
