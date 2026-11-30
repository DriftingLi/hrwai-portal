import { describe, expect, it, vi } from 'vitest'
import { middleware } from '~/middleware'
import { negotiateLocale } from '../portalLocale'

describe('language negotiation', () => {
  it('prefers the remembered choice over browser language and country', () => {
    expect(negotiateLocale('other=x; portal_locale=zh', 'en-GB', 'US')).toBe('zh')
  })

  it('uses the highest weighted supported browser language ahead of country', () => {
    expect(negotiateLocale(undefined, 'ru, zh-CN;q=0.6, en-US;q=0.9', 'CN')).toBe('en')
    expect(negotiateLocale(undefined, 'en;q=0, zh-Hant;q=0.3', 'US')).toBe('zh')
  })

  it('uses the country when the browser has no supported preference', () => {
    expect(negotiateLocale(undefined, 'ru', 'RU')).toBe('en')
    expect(negotiateLocale(undefined, '*', 'MO')).toBe('zh')
    expect(negotiateLocale(undefined, 'fr', 'ZZ')).toBe('zh')
    expect(negotiateLocale(undefined, undefined)).toBe('zh')
  })
})

describe('EdgeOne locale entry point', () => {
  it('returns private redirects and preserves the request query', async () => {
    const request = new Request('https://www.hrwai.cn/?ref=trade-show')
    const next = vi.fn()
    const english = await middleware({ request, next, geo: { countryCodeAlpha2: 'US' } })
    const chinese = await middleware({ request, next, geo: { countryCodeAlpha2: 'CN' } })
    expect(english.status).toBe(302)
    expect(english.headers.get('location')).toBe('/en?ref=trade-show')
    expect(english.headers.get('cache-control')).toBe('private, no-store')
    expect(chinese.headers.get('location')).toBe('/zh?ref=trade-show')
    expect(next).not.toHaveBeenCalled()
  })

  it('passes explicit language URLs through', () => {
    const next = vi.fn(() => new Response())
    middleware({
      request: new Request('https://www.hrwai.cn/en/news', { headers: { Cookie: 'portal_locale=zh' } }),
      next
    })
    expect(next).toHaveBeenCalledOnce()
  })
})
