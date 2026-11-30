import { usePortalLocale } from '~/composables/usePortalLocale'
import { useSiteLinks } from '~/composables/useSiteLinks'
import type { PortalLocale } from '~/utils/portalLocale'

export function usePortalAlternates(paths: Record<PortalLocale, string>, defaultPath: string) {
  const { locale } = usePortalLocale()
  const { site } = useSiteLinks()
  useHead(() => ({
    link: [
      { rel: 'canonical', href: site(paths[locale.value]) },
      { rel: 'alternate', hreflang: 'zh-CN', href: site(paths.zh) },
      { rel: 'alternate', hreflang: 'en', href: site(paths.en) },
      { rel: 'alternate', hreflang: 'x-default', href: site(defaultPath) }
    ]
  }))
}
