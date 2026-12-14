import { featuredApi, featuredArticlePath } from '~/api/featured'
import { equipment } from '~/config/equipment'
import { portalLocales, productPath, type PortalLocale } from '~/utils/portalLocale'
import type { SitemapUrl } from './staticUrls'
import { STATIC_URLS } from './staticUrls'

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event)
  const products = config.public.productCatalog
    ? await $fetch<{ data: { id: string }[] }>('/api/portal/products', { baseURL: config.apiInternalBase })
      .then(result => result.data).catch(() => [])
    : equipment
  const details = products.flatMap(item => portalLocales.map(locale => ({ loc: productPath(locale, item.id) })))
  const sections = await Promise.all(portalLocales.map(language => getArticleUrls(config.apiInternalBase, language)))
  return [...STATIC_URLS, ...details, ...sections.flat()]
})

async function getArticleUrls(base: string, language: PortalLocale): Promise<SitemapUrl[]> {
  const urls: SitemapUrl[] = []
  let pages = 1
  try {
    for (let page = 1; page <= pages; page++) {
      const data = await featuredApi.getPublicList({
        page,
        page_size: 100,
        language
      }, base)
      pages = data.pages
      for (const item of data.items) {
        urls.push({
          loc: featuredArticlePath(item),
          ...(item.published_at ? { lastmod: item.published_at.slice(0, 10) } : {})
        })
      }
    }
  } catch {
    // If one feed is unavailable, keep the static URLs and any pages already fetched.
  }
  return urls
}
