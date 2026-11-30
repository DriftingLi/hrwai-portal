export type PortalLocale = 'zh' | 'en'

export const localeCookie = 'portal_locale'
export const localeRedirectHeaders = {
  'Cache-Control': 'private, no-store',
  Vary: 'Accept-Language, Cookie'
}

export const homePaths: Record<PortalLocale, string> = { zh: '/zh', en: '/en' }
export const archivePaths: Record<PortalLocale, string> = { zh: '/news', en: '/en/news' }

export function localeForPath(path: string): PortalLocale {
  return path === '/en' || path.startsWith('/en/') ? 'en' : 'zh'
}

export function negotiateLocale(cookie: string | undefined, language: string | undefined, country?: string): PortalLocale {
  const preference = cookie?.match(/(?:^|;)[\t ]*portal_locale=(zh|en)(?:;|$)/)?.[1]
  if (preference === 'zh' || preference === 'en') return preference

  let browserLocale: PortalLocale | undefined
  let bestQuality = 0
  for (const entry of language?.split(',') ?? []) {
    const [tag, weight] = entry.trim().toLowerCase().split(';').map((part) => part.trim())
    const primary = tag?.match(/^(zh|en)(?:-[a-z0-9]{1,8})*$/)?.[1]
    if (primary !== 'zh' && primary !== 'en') continue
    const quality = weight === undefined ? 1 : Number(weight.match(/^q=([01](?:\.\d{0,3})?|\.\d{1,3})$/)?.[1])
    if (quality > bestQuality && quality <= 1) {
      browserLocale = primary
      bestQuality = quality
    }
  }
  if (browserLocale) return browserLocale

  const region = country?.toUpperCase() ?? ''
  if (!/^[A-Z]{2}$/.test(region) || ['XX', 'ZZ', 'CN', 'HK', 'MO', 'TW'].includes(region)) return 'zh'
  return 'en'
}

export function languageSwitchPath(locale: PortalLocale, path: string, hash: string): string {
  if (path === '/' || path === '/zh' || path === '/en' || path === '/zh/' || path === '/en/') {
    return homePaths[locale] + hash
  }
  return archivePaths[locale]
}
