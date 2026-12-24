// EdgeOne Makers root middleware (V8 runtime, pure Web APIs — no Node built-ins).
// Scope is intentionally narrow (see `config.matcher`):
//   1. GET/HEAD `/` → 302 to /zh, /en or /ru using Cookie → Accept-Language → Geo countryCodeAlpha2,
//      preserving the query string with `Cache-Control: private, no-store` and `Vary: Accept-Language, Cookie`.
//      The static `src/pages/index.astro` page is the no-middleware fallback.
//   2. GET/HEAD on the three legacy catalog paths with `?category=mall-c152` → 301 to the merged
//      `attachments-accessories/mall-c151` node (preserves other query parameters, drops `category`).
// Deterministic path-only redirects (hidden news categories, old /products/.../mall-c152 paths) live in
// edgeone.json `redirects` and never reach this middleware.
import { homePaths, localeForPath, localeRedirectHeaders, negotiateLocale, productNodePath } from './src/i18n/locale'

interface EdgeContext {
  request: Request
  geo?: { countryCodeAlpha2?: string }
  next: () => Response | Promise<Response>
}

export const config = {
  matcher: [
    '/',
    '/products', '/products/',
    '/products/attachments-accessories', '/products/attachments-accessories/',
    '/products/group/parts-tools', '/products/group/parts-tools/',
    '/en/products', '/en/products/',
    '/en/products/attachments-accessories', '/en/products/attachments-accessories/',
    '/en/products/group/parts-tools', '/en/products/group/parts-tools/',
    '/ru/products', '/ru/products/',
    '/ru/products/attachments-accessories', '/ru/products/attachments-accessories/',
    '/ru/products/group/parts-tools', '/ru/products/group/parts-tools/'
  ]
}

const LEGACY_FILTER_CATEGORY = 'mall-c152'
const LEGACY_FILTER_PATHS = ['/products', '/products/attachments-accessories', '/products/group/parts-tools'] as const
const LEGACY_TARGET = { primary: 'attachments-accessories', node: 'mall-c151' } as const
const READ_METHODS = ['GET', 'HEAD']

export function middleware({ request, geo, next }: EdgeContext) {
  const url = new URL(request.url)

  if (url.pathname === '/') {
    if (!READ_METHODS.includes(request.method)) return next()
    const locale = negotiateLocale(
      request.headers.get('Cookie') ?? undefined,
      request.headers.get('Accept-Language') ?? undefined,
      geo?.countryCodeAlpha2
    )
    return new Response(null, {
      status: 302,
      headers: { ...localeRedirectHeaders, Location: homePaths[locale] + url.search }
    })
  }

  if (!READ_METHODS.includes(request.method)) return next()
  const normalizedPath = url.pathname.replace(/^\/(en|ru)(?=\/)/, '').replace(/\/$/, '')
  if (!(LEGACY_FILTER_PATHS as readonly string[]).includes(normalizedPath)) return next()
  const categories = url.searchParams.getAll('category')
  if (categories.length !== 1 || categories[0] !== LEGACY_FILTER_CATEGORY) return next()

  const params = new URLSearchParams(url.searchParams)
  params.delete('category')
  const search = params.toString()
  const target = productNodePath(localeForPath(url.pathname), LEGACY_TARGET.primary, LEGACY_TARGET.node)
  return new Response(null, {
    status: 301,
    headers: { Location: target + (search ? '?' + search : '') }
  })
}
