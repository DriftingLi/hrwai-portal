import type { APIRoute } from 'astro'
import { buildSiteUrl } from '../seo/site-url'
import { loadPortalContext } from '../snapshot/runtime'

// Static endpoint: Astro writes the rendered text to dist/robots.txt at build time.
export const prerender = true

export const GET: APIRoute = async () => {
  const { config } = await loadPortalContext()
  const body = `User-agent: *\nAllow: /\n\nSitemap: ${buildSiteUrl('/sitemap.xml', config.siteUrl)}\n`
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}
