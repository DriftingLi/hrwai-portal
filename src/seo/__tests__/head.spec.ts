import { describe, expect, it } from 'vitest'
import { homePaths } from '../../i18n/locale'
import { buildSeoHead, formatDocumentTitle, organizationJsonLd, serializeJsonLd } from '../head'
import { heroFontPreloads } from '../../site/fonts'

describe('formatDocumentTitle', () => {
  it('appends the localized site name and falls back to it when the page has no title', () => {
    expect(formatDocumentTitle('公司动态', 'zh')).toBe('公司动态 | 工程车之家')
    expect(formatDocumentTitle('  ', 'zh')).toBe('工程车之家')
    expect(formatDocumentTitle('Products', 'en')).toBe('Products | Heavy Equipment Home')
    expect(formatDocumentTitle('Новости', 'ru')).toBe('Новости | Центр спецтехники')
  })
})

describe('serializeJsonLd', () => {
  it('escapes script-breaking characters while staying valid JSON', () => {
    const value = { headline: '</script><script>alert(1)</script>', url: 'https://x.test/?a=1&b=2' }
    const encoded = serializeJsonLd(value)
    expect(encoded).not.toContain('<')
    expect(encoded).not.toContain('>')
    expect(encoded).toContain('\\u003c/script\\u003e')
    expect(JSON.parse(encoded)).toEqual(value)
  })
})

describe('buildSeoHead', () => {
  it('builds canonical, trilingual hreflang/x-default, Open Graph, Twitter and JSON-LD for an absolute site', () => {
    const head = buildSeoHead({
      locale: 'zh',
      title: '公司动态 | 工程车之家',
      description: '公司动态、行业新闻与产品资讯。',
      canonicalPath: '/zh',
      alternates: homePaths,
      xDefaultPath: '/',
      ogType: 'website',
      ogImage: '/images/hero-b-1672.webp',
      jsonLd: [{ '@type': 'BreadcrumbList' }],
      preloadFonts: heroFontPreloads('zh')
    }, 'https://hrwai.cn')
    expect(head.htmlLang).toBe('zh-CN')
    expect(head.canonical).toBe('https://www.hrwai.cn/zh')
    expect(head.alternates).toEqual([
      { hreflang: 'zh-CN', href: 'https://www.hrwai.cn/zh' },
      { hreflang: 'en', href: 'https://www.hrwai.cn/en' },
      { hreflang: 'ru', href: 'https://www.hrwai.cn/ru' }
    ])
    expect(head.xDefault).toBe('https://www.hrwai.cn/')
    expect(head.openGraph).toMatchObject({
      title: '公司动态 | 工程车之家',
      description: '公司动态、行业新闻与产品资讯。',
      type: 'website',
      url: 'https://www.hrwai.cn/zh',
      image: 'https://www.hrwai.cn/images/hero-b-1672.webp',
      locale: 'zh_CN',
      siteName: '工程车之家'
    })
    expect(head.twitter).toMatchObject({ card: 'summary_large_image', title: '公司动态 | 工程车之家' })
    expect(head.jsonLd).toHaveLength(1)
    expect(JSON.parse(head.jsonLd[0]!)).toEqual({ '@type': 'BreadcrumbList' })
    expect(head.preloadFonts).toHaveLength(4)
  })

  it('keeps canonical-only pages without alternates and leaves external images untouched', () => {
    const head = buildSeoHead({
      locale: 'en',
      title: 'Company update | Heavy Equipment Home',
      description: 'Summary',
      canonicalPath: '/en/content/201',
      ogType: 'article',
      ogImage: 'https://cdn.example.com/cover.webp',
      twitterCard: 'summary',
      robots: 'noindex,follow'
    }, 'https://hrwai.cn')
    expect(head.alternates).toEqual([])
    expect(head.xDefault).toBeUndefined()
    expect(head.openGraph.image).toBe('https://cdn.example.com/cover.webp')
    expect(head.twitter.card).toBe('summary')
    expect(head.robots).toBe('noindex,follow')
    expect(head.jsonLd).toEqual([])
  })
})

describe('organizationJsonLd', () => {
  it('builds the shared Organization graph with the localized home URL and logo', () => {
    expect(organizationJsonLd('en', 'https://hrwai.cn')).toEqual({
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: 'HRWAI (Guangzhou) Artificial Intelligence Technology Co., Ltd.',
      alternateName: 'HRWAI-TECH / Heavy Equipment Home',
      url: 'https://www.hrwai.cn/en',
      logo: 'https://www.hrwai.cn/images/hrwai-logo.png'
    })
  })
})

describe('heroFontPreloads', () => {
  it('preloads only zh/en hero subsets and nothing for ru', () => {
    expect(heroFontPreloads('zh').every(url => url.includes('MiSans-Heavy'))).toBe(true)
    expect(heroFontPreloads('en')).toHaveLength(1)
    expect(heroFontPreloads('ru')).toEqual([])
  })
})
