import { usePortalLocale } from '~/composables/usePortalLocale'
import { useSiteLinks } from '~/composables/useSiteLinks'
import { localeMetadata, portalLocales, type PortalLocale } from '~/utils/portalLocale'

export function usePortalAlternates(paths: Partial<Record<PortalLocale, string>>, defaultPath: string) {
  const { locale } = usePortalLocale()
  const { site } = useSiteLinks()
  useHead(() => ({
    link: [
      { rel: 'canonical', href: site(paths[locale.value] ?? defaultPath) },
      ...portalLocales.flatMap((key) => {
        const path = paths[key]
        return path ? [{ rel: 'alternate', hreflang: localeMetadata[key].language, href: site(path) } as const] : []
      }),
      { rel: 'alternate', hreflang: 'x-default', href: site(defaultPath) }
    ]
  }))
}
