import { homePaths, localeRedirectHeaders, negotiateLocale } from './utils/portalLocale'

interface EdgeContext {
  request: Request
  geo?: { countryCodeAlpha2?: string }
  next: () => Response | Promise<Response>
}

export const config = { matcher: '/' }

export function middleware({ request, geo, next }: EdgeContext) {
  const url = new URL(request.url)
  if (url.pathname !== '/' || !['GET', 'HEAD'].includes(request.method)) return next()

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
