import { describe, expect, it } from 'vitest'
import { isPortalProxyRequest, matchPortalProxyRoute } from '../proxyPolicy'

const mediaId = 'a'.repeat(64)
const imageId = 'cc57ead7-4704-4df0-8d0d-320d3db83f13'

describe('portal proxy allowlist', () => {
  it.each([
    ['GET', '/api/featured-contents?page=1&page_size=6&sort=hot'],
    ['GET', '/api/featured-content/5?no_view=1'],
    ['POST', '/api/featured-content/5/view'],
    ['GET', '/api/portal/products?category=large-forklifts&scope=subtree'],
    ['GET', '/api/portal/products/fl-v7'],
    ['GET', '/api/portal/product-counts'],
    ['GET', '/api/portal/case-filters'],
    ['GET', '/api/portal/cases?industry=logistics'],
    ['GET', '/api/portal/cases?related=abc'],
    ['GET', '/api/portal/cases/logistics-story'],
    ['GET', '/api/portal/showcase-featured'],
    ['GET', '/api/portal/products/fl-v7/related'],
    ['GET', '/api/portal/media/' + mediaId + '/thumb.jpg'],
    ['GET', '/api/portal/media/' + mediaId + '/detail.jpg'],
    ['GET', '/api/portal/media/' + mediaId + '/hd.jpg'],
    ['GET', '/api/portal/media/' + mediaId + '/play.mp4'],
    ['GET', '/api/portal/product-images/' + imageId],
    ['POST', '/api/portal/inquiries'],
    ['GET', '/static/uploads/featured/cover.webp'],
    ['HEAD', '/static/uploads/featured/a.webp?v=1'],
    ['GET', '/static/uploads/featured/docx/plan_1700000000000.docx'],
    ['GET', '/static/uploads/featured/docx-media/abc123.jpg'],
    ['GET', '/static/uploads/images/portal-products/' + imageId + '_1700000000000.webp'],
    ['GET', '/static/uploads/featured/%E4%B8%AD%E6%96%87%20%E5%9B%BE.webp'],
    ['GET', '/static/uploads/featured/' + encodeURIComponent('产品 & 配件（新）_v1.2.webp')],
    ['GET', '/static/uploads/featured/underscore_name.pdf']
  ])('allows public portal call %s %s', (method, url) => {
    expect(isPortalProxyRequest(url)).toBe(true)
    expect(matchPortalProxyRoute(method, url)).toMatchObject({ route: expect.any(String) })
  })

  it.each([
    ['GET', '/api/admin/featured-contents'],
    ['GET', '/api/admin/portal-products'],
    ['GET', '/api/admin/portal-showcases'],
    ['GET', '/api/org/users'],
    ['GET', '/api/portal/industries'],
    ['GET', '/api/portal/products/'],
    ['GET', '/api/portal/products/fl-v7/admin'],
    ['GET', '/api/portal/cases/unknown/deeper'],
    ['GET', '/api/portal/products/fl-v7/related/more'],
    ['GET', '/api/portal/media/' + mediaId + '/original.jpg'],
    ['GET', '/api/portal/media/' + 'b'.repeat(63) + '/thumb.jpg'],
    ['GET', '/api/portal/product-images/not-a-uuid'],
    ['GET', '/api/featured-content/0'],
    ['GET', '/api/featured-content/-1'],
    ['GET', '/api/featured-content/abc'],
    ['GET', '/api/featured-contents/5'],
    ['POST', '/api/portal/products'],
    ['PUT', '/api/portal/products/fl-v7'],
    ['DELETE', '/api/portal/cases/logistics-story'],
    ['GET', '/api/portal/inquiries'],
    ['GET', '/api/featured-content/5/view'],
    ['HEAD', '/api/portal/products'],
    ['get', '/api/portal/products'],
    ['POST', '/static/uploads/featured/cover.webp'],
    ['GET', '/static/uploads/feed/cover.webp'],
    ['GET', '/static/uploads/avatars/me.png'],
    ['GET', '/static/uploads/images/forum/a.jpg'],
    ['GET', '/static/uploads/featured/nested/cover.webp'],
    ['GET', '/static/uploads/featured/.secret'],
    ['GET', '/static/favicon.ico'],
    ['GET', '/api'],
    ['GET', '/static']
  ])('locally rejects unlisted route or method %s %s', (method, url) => {
    expect(matchPortalProxyRoute(method, url)).toBeUndefined()
  })

  it.each([
    '/api/portal/products/../admin/users',
    '/api/portal/products/%2e%2e/admin/users',
    '/api/portal/products/foo%2f..%2fadmin',
    '/api/portal/products/foo%5c..%5cadmin',
    '/api/portal/cases/foo..bar',
    '/api/portal/cases/foo%2ebar',
    '/api/portal/products/fl%2Dv7',
    '//api/portal/products',
    '/api//portal/products',
    '/api/portal/products%3fadmin',
    '/static/uploads/featured/../avatars/me.png',
    '/static/uploads/featured/%2e%2e/avatars/me.png',
    '/static/uploads/featured/a%2fb.webp',
    '/static/uploads/featured/a%5cb.webp',
    '/static/uploads/featured/a%00.webp',
    '/static/uploads/images/portal-products/..%2f..%2fsecret.webp',
    '/static/uploads/images/portal-products/a/b.webp',
    '/static/uploads/featured/%252e%252e%252fsecret.webp',
    '/static/uploads/featured/%2500.webp',
    '/static/uploads/featured/a%0db%0a.webp',
    '/static/uploads/featured/%E2%80%AE.webp',
    '/static/uploads/featured/%20leading.webp',
    '/static/uploads/featured/a%5Cb.webp',
    '/static/uploads/featured/%c0%af.webp'
  ])('default-denies non-canonical traversal or encoding %s', (url) => {
    expect(matchPortalProxyRoute('GET', url)).toBeUndefined()
    expect(isPortalProxyRequest(url)).toBe(url.startsWith('/api') || url.startsWith('/static'))
  })

  it('does not mistake a query string for a path segment', () => {
    expect(matchPortalProxyRoute('GET', '/api/portal/products?redirect=/api/admin/users')).toBeDefined()
    expect(matchPortalProxyRoute('GET', '/api/admin/users?next=/api/portal/products')).toBeUndefined()
  })
})
