import type { APIRoute } from 'astro'
import { buildSitemapEntries, renderSitemapXml } from '../seo/sitemap'
import { loadPortalContext } from '../snapshot/runtime'

// Static endpoint: Astro writes the rendered XML to dist/sitemap.xml at build time.
export const prerender = true

export const GET: APIRoute = async () => {
  const context = await loadPortalContext()
  const xml = renderSitemapXml(buildSitemapEntries(context.snapshot, context.config.siteUrl))
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } })
}
