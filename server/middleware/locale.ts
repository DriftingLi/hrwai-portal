import { getRequestHeader, getRequestURL, sendRedirect, setResponseHeaders } from 'h3'
import { homePaths, localeRedirectHeaders, negotiateLocale } from '../../utils/portalLocale'
import { cloudflareCountry } from '../utils/requestCountry'

export default defineEventHandler((event) => {
  const url = getRequestURL(event)
  if (url.pathname !== '/' || !['GET', 'HEAD'].includes(event.method)) return

  const locale = negotiateLocale(
    getRequestHeader(event, 'cookie'),
    getRequestHeader(event, 'accept-language'),
    cloudflareCountry(event.context)
  )
  setResponseHeaders(event, localeRedirectHeaders)
  return sendRedirect(event, homePaths[locale] + url.search, 302)
})
