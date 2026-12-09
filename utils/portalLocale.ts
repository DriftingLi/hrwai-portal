export const portalLocales = ['zh', 'en', 'ru'] as const
export type PortalLocale = typeof portalLocales[number]

export const localeMetadata = {
  zh: { language: 'zh-CN', ogLocale: 'zh_CN', switchLabel: '中文', name: '中文' },
  en: { language: 'en', ogLocale: 'en_US', switchLabel: 'EN', name: 'English' },
  ru: { language: 'ru', ogLocale: 'ru_RU', switchLabel: 'Русский', name: 'Русский' }
} as const

export const localeCookie = 'portal_locale'
export const localeRedirectHeaders = {
  'Cache-Control': 'private, no-store',
  Vary: 'Accept-Language, Cookie'
}

export const homePaths: Record<PortalLocale, string> = { zh: '/zh', en: '/en', ru: '/ru' }
export const archivePaths: Record<PortalLocale, string> = { zh: '/news', en: '/en/news', ru: '/ru/news' }
export const productCatalogPaths: Record<PortalLocale, string> = { zh: '/products', en: '/en/products', ru: '/ru/products' }

export function productCategoryPath(locale: PortalLocale, category: string): string {
  return productCatalogPaths[locale] + '/' + category
}

export function productGroupPath(locale: PortalLocale, group: string): string {
  return productCategoryPath(locale, 'group/' + group)
}

export function productGroupFromPath(path: string): string | undefined {
  return path.match(/^\/(?:en\/|ru\/)?products\/group\/([a-z-]+)\/?$/)?.[1]
}

export function productCategoryFromPath(path: string): string | undefined {
  return path.match(/^\/(?:en\/|ru\/)?products\/([a-z-]+)\/?$/)?.[1]
}

export function localeForPath(path: string): PortalLocale {
  if (path === '/ru' || path.startsWith('/ru/')) return 'ru'
  return path === '/en' || path.startsWith('/en/') ? 'en' : 'zh'
}

export function negotiateLocale(cookie: string | undefined, language: string | undefined, country?: string): PortalLocale {
  const preference = cookie?.match(/(?:^|;)[\t ]*portal_locale=(zh|en|ru)(?:;|$)/)?.[1]
  if (preference === 'zh' || preference === 'en' || preference === 'ru') return preference

  let browserLocale: PortalLocale | undefined
  let bestQuality = 0
  for (const entry of language?.split(',') ?? []) {
    const [tag, weight] = entry.trim().toLowerCase().split(';').map((part) => part.trim())
    const primary = tag?.match(/^(zh|en|ru)(?:-[a-z0-9]{1,8})*$/)?.[1]
    if (primary !== 'zh' && primary !== 'en' && primary !== 'ru') continue
    const quality = weight === undefined ? 1 : Number(weight.match(/^q=([01](?:\.\d{0,3})?|\.\d{1,3})$/)?.[1])
    if (quality > bestQuality && quality <= 1) {
      browserLocale = primary
      bestQuality = quality
    }
  }
  if (browserLocale) return browserLocale

  const region = country?.toUpperCase() ?? ''
  if (region === 'RU') return 'ru'
  if (!/^[A-Z]{2}$/.test(region) || ['XX', 'ZZ', 'CN', 'HK', 'MO', 'TW'].includes(region)) return 'zh'
  return 'en'
}

export function languageSwitchPath(locale: PortalLocale, path: string, hash: string, productFilter?: unknown): string {
  const normalized = path.replace(/\/$/, '')
  const isHome = !normalized || Object.values(homePaths).includes(normalized)
  const category = productCategoryFromPath(path)
  const group = productGroupFromPath(path)
  const filter = typeof productFilter === 'string' ? '?category=' + encodeURIComponent(productFilter) : ''
  if (Object.values(productCatalogPaths).includes(normalized)) return productCatalogPaths[locale] + filter + hash
  if (group) {
    return productGroupPath(locale, group) + filter + hash
  }
  if (category) return productCategoryPath(locale, category)
  return isHome ? homePaths[locale] + hash : archivePaths[locale]
}
