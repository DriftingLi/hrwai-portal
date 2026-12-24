// sitemap 数据源：页面、产品、文章、案例与方案均来自同一份构建快照。
import { featuredArticlePath } from '../content/featured'
import { storyURL } from '../content/showcase'
import { solutions } from '../content/solutions'
import { productPath, portalLocales } from '../i18n/locale'
import { caseSummaries, compareFeaturedLatest } from '../snapshot/derive'
import type { PortalSnapshot } from '../snapshot/normalize'
import { buildSiteUrl } from './site-url'
import { STATIC_URLS } from './static-urls'

export interface SitemapPathEntry {
  path: string
  lastmod?: string
}

export interface SitemapEntry {
  loc: string
  lastmod?: string
}

/** 相对路径清单（去重、保持首次出现顺序，不包含根路径 '/'）。 */
export function sitemapPaths(snapshot: PortalSnapshot): SitemapPathEntry[] {
  const entries: SitemapPathEntry[] = []
  const seen = new Set<string>()
  const add = (path: string, lastmod?: string) => {
    if (seen.has(path)) return
    seen.add(path)
    entries.push(lastmod ? { path, lastmod } : { path })
  }
  for (const url of STATIC_URLS) add(url.loc, url.lastmod)
  for (const product of snapshot.products) {
    for (const locale of portalLocales) add(productPath(locale, product.id))
  }
  for (const locale of portalLocales) {
    const articles = [...snapshot.featured[locale]].sort(compareFeaturedLatest)
    for (const article of articles) add(featuredArticlePath(article), article.published_at?.slice(0, 10))
  }
  const cases = caseSummaries(snapshot)
  for (const locale of portalLocales) {
    add(storyURL(locale, 'case'))
    for (const story of cases) {
      const lastmod = story.publishedAt ? story.publishedAt.slice(0, 10) : undefined
      add(storyURL(locale, 'case', story.data.slug), lastmod)
    }
  }
  for (const locale of portalLocales) {
    add(storyURL(locale, 'solution'))
    for (const solution of solutions) add(storyURL(locale, 'solution', solution.data.slug))
  }
  return entries
}

export function buildSitemapEntries(snapshot: PortalSnapshot, siteUrl: string): SitemapEntry[] {
  return sitemapPaths(snapshot).map(entry => ({
    loc: buildSiteUrl(entry.path, siteUrl),
    ...(entry.lastmod ? { lastmod: entry.lastmod } : {})
  }))
}

function escapeXml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;')
}

export function renderSitemapXml(entries: SitemapEntry[]): string {
  const lines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries.map(entry => {
      const lastmod = entry.lastmod ? `<lastmod>${escapeXml(entry.lastmod)}</lastmod>` : ''
      return `  <url><loc>${escapeXml(entry.loc)}</loc>${lastmod}</url>`
    }),
    '</urlset>',
    ''
  ]
  return lines.join('\n')
}
