import { getRequestHeader, getRequestURL, sendRedirect, setResponseHeaders } from 'h3'
import { homePaths, localeRedirectHeaders, negotiateLocale } from '../../utils/portalLocale'

export default defineEventHandler((event) => {
  const url = getRequestURL(event)
  if (url.pathname !== '/' || !['GET', 'HEAD'].includes(event.method)) return

  const locale = negotiateLocale(getRequestHeader(event, 'cookie'), getRequestHeader(event, 'accept-language'))
  setResponseHeaders(event, localeRedirectHeaders)
  return sendRedirect(event, homePaths[locale] + url.search, 302)
})
