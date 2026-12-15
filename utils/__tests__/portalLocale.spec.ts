import { describe, expect, it, vi } from 'vitest'
import { middleware } from '~/middleware'
import { isProductDetailPath, languageSwitchPath, negotiateLocale } from '../portalLocale'

describe('language negotiation', () => {
  it('prefers the remembered choice over browser language and country', () => {
    expect(negotiateLocale('other=x; portal_locale=zh', 'en-GB', 'US')).toBe('zh')
    expect(negotiateLocale('portal_locale=ru', 'en-GB', 'US')).toBe('ru')
  })

  it('uses the highest weighted supported browser language ahead of country', () => {
    expect(negotiateLocale(undefined, 'ru-RU, zh-CN;q=0.6, en-US;q=0.9', 'CN')).toBe('ru')
    expect(negotiateLocale(undefined, 'ru;q=0.4, en-US;q=0.9', 'RU')).toBe('en')
    expect(negotiateLocale(undefined, 'en;q=0, zh-Hant;q=0.3', 'US')).toBe('zh')
  })

  it('uses the country when the browser has no supported preference', () => {
    expect(negotiateLocale(undefined, 'fr', 'RU')).toBe('ru')
    expect(negotiateLocale(undefined, 'fr', 'DE')).toBe('en')
    expect(negotiateLocale(undefined, '*', 'MO')).toBe('zh')
    expect(negotiateLocale(undefined, 'fr', 'ZZ')).toBe('en')
    expect(negotiateLocale(undefined, undefined)).toBe('en')
  })
})

describe('language switch paths', () => {
  it('keeps home anchors and sends articles to the target language archive', () => {
    expect(languageSwitchPath('en', '/ru/product/prd-000001', '')).toBe('/en/product/prd-000001')
    expect(languageSwitchPath('zh', '/en/product/nte240', '')).toBe('/product/nte240')
    expect(languageSwitchPath('ru', '/en', '#products')).toBe('/ru#products')
    expect(languageSwitchPath('ru', '/en', '#featured')).toBe('/ru#featured')
    expect(languageSwitchPath('ru', '/en/content/45', '')).toBe('/ru/news')
    expect(languageSwitchPath('zh', '/ru/content/72', '')).toBe('/news')
    expect(languageSwitchPath('ru', '/products/loaders', '')).toBe('/ru/products/loaders')
    expect(languageSwitchPath('zh', '/en/products/drill-rigs/', '')).toBe('/products/drill-rigs')
    expect(languageSwitchPath('ru', '/products/excavators/mall-c253', '')).toBe('/ru/products/excavators/mall-c253')
    expect(languageSwitchPath('zh', '/en/products/forklift-parts/mall-c93/', '#top')).toBe('/products/forklift-parts/mall-c93#top')
    expect(languageSwitchPath('en', '/ru', '#products')).toBe('/en#products')
  })
})

describe('product detail paths', () => {
  it('matches the three localized product detail routes only', () => {
    expect(isProductDetailPath('/product/demo')).toBe(true)
    expect(isProductDetailPath('/en/product/demo')).toBe(true)
    expect(isProductDetailPath('/ru/product/demo/')).toBe(true)
    expect(isProductDetailPath('/products/demo')).toBe(false)
    expect(isProductDetailPath('/products')).toBe(false)
    expect(isProductDetailPath('/product')).toBe(false)
    expect(isProductDetailPath('/product/demo/gallery')).toBe(false)
    expect(isProductDetailPath('/zh')).toBe(false)
  })
})

describe('EdgeOne locale entry point', () => {
  it('returns private redirects and preserves the request query', async () => {
    const request = new Request('https://www.hrwai.cn/?ref=trade-show')
    const next = vi.fn()
    const english = await middleware({ request, next, geo: { countryCodeAlpha2: 'US' } })
    const chinese = await middleware({ request, next, geo: { countryCodeAlpha2: 'CN' } })
    const russian = await middleware({ request, next, geo: { countryCodeAlpha2: 'RU' } })
    expect(english.status).toBe(302)
    expect(english.headers.get('location')).toBe('/en?ref=trade-show')
    expect(english.headers.get('cache-control')).toBe('private, no-store')
    expect(chinese.headers.get('location')).toBe('/zh?ref=trade-show')
    expect(russian.headers.get('location')).toBe('/ru?ref=trade-show')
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
