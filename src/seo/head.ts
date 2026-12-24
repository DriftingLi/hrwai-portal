// SEO 头信息纯构建器：PortalLayout/SeoHead.astro 与页面 props 共用。
import { portalIdentity } from '../i18n/copy'
import { homePaths, localeMetadata, portalLocales, type PortalLocale } from '../i18n/locale'
import { toAbsoluteUrl } from '../media/resolve-media'
import { portalLogo } from '../site/brand'
import { buildSiteUrl } from './site-url'

export interface PreloadImage {
  href: string
  type?: string
  imagesrcset?: string
  imagesizes?: string
  fetchpriority?: 'high' | 'low' | 'auto'
}

export interface SeoHeadInput {
  locale: PortalLocale
  /** 最终文档标题（用 formatDocumentTitle 生成）；空串回退站点名 */
  title: string
  description: string
  /** 站内 canonical 路径（如 /zh 或 /content/101） */
  canonicalPath: string
  /** 仅传入确实存在的三语对应页；不传则不输出 hreflang */
  alternates?: Partial<Record<PortalLocale, string>>
  xDefaultPath?: string
  ogType?: 'website' | 'article' | 'product'
  ogImage?: string
  ogImageAlt?: string
  twitterCard?: 'summary' | 'summary_large_image'
  robots?: string
  /** 结构化数据对象；序列化时自动转义 < > & 防止脚本注入 */
  jsonLd?: unknown[]
  preloadFonts?: string[]
  preloadImages?: PreloadImage[]
}

export interface SeoHeadData {
  locale: PortalLocale
  htmlLang: string
  title: string
  description: string
  canonical: string
  alternates: { hreflang: string; href: string }[]
  xDefault?: string
  openGraph: {
    title: string
    description: string
    type: string
    url: string
    image?: string
    imageAlt?: string
    locale: string
    siteName: string
  }
  twitter: { card: string; title: string; description: string; image?: string }
  robots?: string
  jsonLd: string[]
  preloadFonts: string[]
  preloadImages: PreloadImage[]
}

export function formatDocumentTitle(title: string, locale: PortalLocale): string {
  const clean = title.trim()
  return clean ? `${clean} | ${portalIdentity[locale].name}` : portalIdentity[locale].name
}

/** JSON-LD 序列化：转义 < > &，避免正文/标题中出现 </script> 提前闭合脚本标签。 */
export function serializeJsonLd(value: unknown): string {
  return JSON.stringify(value).replace(/[<>&]/g, char => char === '<' ? '\\u003c' : char === '>' ? '\\u003e' : '\\u0026')
}

export function buildSeoHead(input: SeoHeadInput, siteUrl: string): SeoHeadData {
  const metadata = localeMetadata[input.locale]
  const identity = portalIdentity[input.locale]
  const canonical = buildSiteUrl(input.canonicalPath, siteUrl)
  const alternates = portalLocales.flatMap(locale => {
    const path = input.alternates?.[locale]
    return path ? [{ hreflang: localeMetadata[locale].language, href: buildSiteUrl(path, siteUrl) }] : []
  })
  const xDefault = input.xDefaultPath !== undefined ? buildSiteUrl(input.xDefaultPath, siteUrl) : undefined
  const ogImage = input.ogImage ? toAbsoluteUrl(input.ogImage, siteUrl) : undefined
  const title = input.title.trim() || identity.name
  const description = input.description
  return {
    locale: input.locale,
    htmlLang: metadata.language,
    title,
    description,
    canonical,
    alternates,
    ...(xDefault ? { xDefault } : {}),
    openGraph: {
      title,
      description,
      type: input.ogType ?? 'website',
      url: canonical,
      ...(ogImage ? { image: ogImage } : {}),
      ...(input.ogImageAlt ? { imageAlt: input.ogImageAlt } : {}),
      locale: metadata.ogLocale,
      siteName: identity.name
    },
    twitter: {
      card: input.twitterCard ?? 'summary_large_image',
      title,
      description,
      ...(ogImage ? { image: ogImage } : {})
    },
    ...(input.robots ? { robots: input.robots } : {}),
    jsonLd: (input.jsonLd ?? []).map(serializeJsonLd),
    preloadFonts: input.preloadFonts ? [...input.preloadFonts] : [],
    preloadImages: (input.preloadImages ?? []).map(image => ({ ...image }))
  }
}

export function organizationJsonLd(locale: PortalLocale, siteUrl: string) {
  const identity = portalIdentity[locale]
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: identity.company,
    alternateName: identity.brand,
    url: buildSiteUrl(homePaths[locale], siteUrl),
    logo: buildSiteUrl(portalLogo, siteUrl)
  }
}
