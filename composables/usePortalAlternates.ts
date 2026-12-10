import { toValue, type MaybeRefOrGetter } from 'vue'
import { usePortalLocale } from '~/composables/usePortalLocale'
import { useSiteLinks } from '~/composables/useSiteLinks'
import { localeMetadata, portalLocales, type PortalLocale } from '~/utils/portalLocale'

export function usePortalAlternates(
  paths: MaybeRefOrGetter<Partial<Record<PortalLocale, string>>>,
  defaultPath: MaybeRefOrGetter<string>
) {
  const { locale } = usePortalLocale()
  const { site } = useSiteLinks()
  useHead(() => {
    const resolved = toValue(paths)
    return {
      link: [
        { rel: 'canonical', href: site(resolved[locale.value] ?? toValue(defaultPath)) },
        ...portalLocales.flatMap((key) => {
          const path = resolved[key]
          return path ? [{ rel: 'alternate', hreflang: localeMetadata[key].language, href: site(path) } as const] : []
        }),
        { rel: 'alternate', hreflang: 'x-default', href: site(toValue(defaultPath)) }
      ]
    }
  })
}
