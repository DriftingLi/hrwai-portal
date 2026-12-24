import { describe, it, expect } from 'vitest'
import { buildSiteUrl } from '../site-url'

describe('buildSiteUrl', () => {
  it('joins the site base and path tolerating duplicate slashes', () => {
    expect(buildSiteUrl('/', 'https://www.example.com/')).toBe('https://www.example.com/')
    expect(buildSiteUrl('/news', 'https://www.example.com')).toBe('https://www.example.com/news')
  })

  it('adds www to bare domains for canonical URLs', () => {
    expect(buildSiteUrl('/', 'https://example.com')).toBe('https://www.example.com/')
    expect(buildSiteUrl('/content/5', 'https://example.com')).toBe(
      'https://www.example.com/content/5'
    )
  })

  it('adds www to bare domains with ports and keeps the port', () => {
    expect(buildSiteUrl('/', 'https://example.com:8443')).toBe('https://www.example.com:8443/')
  })

  it('does not add www to IP addresses or localhost', () => {
    expect(buildSiteUrl('/', 'https://127.0.0.1')).toBe('https://127.0.0.1/')
    expect(buildSiteUrl('/', 'https://localhost:3000')).toBe('https://localhost:3000/')
  })

  it('falls back to a relative path without a site base', () => {
    expect(buildSiteUrl('/news', '')).toBe('/news')
  })
})
