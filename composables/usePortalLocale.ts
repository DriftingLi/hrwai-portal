import { type PortalLocale, archivePaths, homePaths, localeForPath, localeMetadata, productCatalogPaths } from '../src/i18n/locale'
import { portalIdentity as identity, productContact } from '../src/i18n/copy'

export { productContact }

export function usePortalLocale() {
  const route = useRoute()
  // 只在根路径使用协商语言，SSR 结果随 Nuxt payload 水合。
  const homeLocale = useState<PortalLocale>('home-locale', () => useRequestEvent()?.context.homeLocale ?? 'zh')
  const locale = computed(() => route.path === '/' && homeLocale.value
    ? homeLocale.value : localeForPath(route.path))
  return {
    locale,
    identity: computed(() => identity[locale.value]),
    homePath: computed(() => homePaths[locale.value]),
    archivePath: computed(() => archivePaths[locale.value]),
    catalogPath: computed(() => productCatalogPaths[locale.value]),
    metadata: computed(() => localeMetadata[locale.value])
  }
}
