import { describe, expect, it } from 'vitest'
import { mediaAssetUrl, resolveHtmlMediaUrls, resolveMediaUrl, toAbsoluteUrl } from '../resolve-media'

const bases = { apiBase: 'https://api.example.com/', mediaBase: 'https://cdn.example.com/assets/' }

describe('resolveMediaUrl', () => {
  it('keeps empty values, absolute URLs and site-local assets unchanged', () => {
    expect(resolveMediaUrl('', bases)).toBe('')
    expect(resolveMediaUrl('  ', bases)).toBe('')
    expect(resolveMediaUrl('https://cdn.example.com/a.webp', bases)).toBe('https://cdn.example.com/a.webp')
    expect(resolveMediaUrl('data:image/png;base64,AAAA', bases)).toBe('data:image/png;base64,AAAA')
    expect(resolveMediaUrl('/images/equipment/nte240.webp', bases)).toBe('/images/equipment/nte240.webp')
    expect(resolveMediaUrl('/fonts/hero/a.woff2', bases)).toBe('/fonts/hero/a.woff2')
  })

  it('prefixes backend API media with the public API base', () => {
    expect(resolveMediaUrl('/api/portal/product-images/uuid-1', bases))
      .toBe('https://api.example.com/api/portal/product-images/uuid-1')
    expect(resolveMediaUrl('/api/portal/media/asset-1/thumb.jpg', { apiBase: 'https://api.example.com' }))
      .toBe('https://api.example.com/api/portal/media/asset-1/thumb.jpg')
  })

  it('prefixes backend static paths with the media base, falling back to the API base', () => {
    expect(resolveMediaUrl('/static/uploads/featured/a.webp', bases))
      .toBe('https://cdn.example.com/assets/static/uploads/featured/a.webp')
    expect(resolveMediaUrl('/static/uploads/featured/a.webp', { apiBase: 'https://api.example.com' }))
      .toBe('https://api.example.com/static/uploads/featured/a.webp')
    expect(resolveMediaUrl('/uploads/a.webp', { mediaBase: 'https://cdn.example.com' }))
      .toBe('https://cdn.example.com/uploads/a.webp')
  })

  it('leaves unresolved root-relative paths alone when no base is configured', () => {
    expect(resolveMediaUrl('/api/portal/media/a/b.jpg', {})).toBe('/api/portal/media/a/b.jpg')
    expect(resolveMediaUrl('/static/a.webp', {})).toBe('/static/a.webp')
  })
})

describe('resolveHtmlMediaUrls', () => {
  it('rewrites only backend media attributes and keeps internal links intact', () => {
    const html = [
      '<p><img src="/static/uploads/a.webp" alt="a"></p>',
      "<a href='/api/portal/media/asset-1/detail.jpg?x=1&amp;y=2'>file</a>",
      '<a href="/content/45">article</a>',
      '<img src="/images/hero-a-800.webp">',
      '<a href="https://external.example/x">external</a>'
    ].join('')
    const out = resolveHtmlMediaUrls(html, bases)
    expect(out).toContain('src="https://cdn.example.com/assets/static/uploads/a.webp"')
    expect(out).toContain("href='https://api.example.com/api/portal/media/asset-1/detail.jpg?x=1&amp;y=2'")
    expect(out).toContain('href="/content/45"')
    expect(out).toContain('src="/images/hero-a-800.webp"')
    expect(out).toContain('href="https://external.example/x"')
  })
})

describe('mediaAssetUrl', () => {
  it('builds direct media URLs for case assets', () => {
    expect(mediaAssetUrl('asset-1', 'thumb.jpg', bases))
      .toBe('https://api.example.com/api/portal/media/asset-1/thumb.jpg')
    expect(mediaAssetUrl('a/b', 'detail.jpg', {})).toBe('/api/portal/media/a%2Fb/detail.jpg')
  })
})

describe('toAbsoluteUrl', () => {
  it('resolves root-relative media against the normalized site URL', () => {
    expect(toAbsoluteUrl('https://cdn.example.com/a.webp', 'https://example.com')).toBe('https://cdn.example.com/a.webp')
    expect(toAbsoluteUrl('/images/a.webp', 'https://example.com')).toBe('https://www.example.com/images/a.webp')
    expect(toAbsoluteUrl('', 'https://example.com')).toBe('')
  })
})
