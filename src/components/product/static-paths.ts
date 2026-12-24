// Astro 动态路由的 getStaticPaths 数据源：与页面渲染使用同一份快照枚举（src/snapshot/routes）。
import type { PortalLocale } from '../../i18n/locale'
import { enumerateStaticRoutes } from '../../snapshot/routes'
import { loadPortalContext } from '../../snapshot/runtime'

export interface StaticPathEntry {
  params: Record<string, string>
  props: Record<string, string>
}

export async function catalogStaticPaths(locale: PortalLocale, variant: 'category' | 'group' | 'node'): Promise<StaticPathEntry[]> {
  const ctx = await loadPortalContext()
  const entries: StaticPathEntry[] = []
  for (const route of enumerateStaticRoutes(ctx.snapshot)) {
    if (route.kind !== 'product-catalog' || route.locale !== locale || route.variant !== variant) continue
    if (route.variant === 'category') {
      entries.push({ params: { category: route.category! }, props: { category: route.category! } })
    } else if (route.variant === 'group') {
      entries.push({ params: { group: route.group! }, props: { group: route.group! } })
    } else if (route.variant === 'node') {
      entries.push({ params: { category: route.primary!, sub: route.node! }, props: { category: route.primary!, sub: route.node! } })
    }
  }
  return entries
}

export async function productDetailStaticPaths(locale: PortalLocale): Promise<StaticPathEntry[]> {
  const ctx = await loadPortalContext()
  return enumerateStaticRoutes(ctx.snapshot).flatMap(route =>
    route.kind === 'product-detail' && route.locale === locale
      ? [{ params: { code: route.code }, props: { code: route.code } }]
      : []
  )
}

export async function caseDetailStaticPaths(locale: PortalLocale): Promise<StaticPathEntry[]> {
  const ctx = await loadPortalContext()
  return enumerateStaticRoutes(ctx.snapshot).flatMap(route =>
    route.kind === 'case-detail' && route.locale === locale
      ? [{ params: { slug: route.slug }, props: { slug: route.slug } }]
      : []
  )
}

export async function solutionDetailStaticPaths(locale: PortalLocale): Promise<StaticPathEntry[]> {
  const ctx = await loadPortalContext()
  return enumerateStaticRoutes(ctx.snapshot).flatMap(route =>
    route.kind === 'solution-detail' && route.locale === locale
      ? [{ params: { slug: route.slug }, props: { slug: route.slug } }]
      : []
  )
}
