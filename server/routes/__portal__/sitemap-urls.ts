import { englishFeaturedCategory, featuredApi, featuredArticlePath } from '~/api/featured'
import type { SitemapUrl } from './staticUrls'
import { STATIC_URLS } from './staticUrls'

export default defineEventHandler(async (event) => {
  const base = useRuntimeConfig(event).apiInternalBase
  const sections = await Promise.all([getArticleUrls(base), getArticleUrls(base, englishFeaturedCategory)])
  return [...STATIC_URLS, ...sections.flat()]
})

async function getArticleUrls(base: string, category?: string): Promise<SitemapUrl[]> {
  const urls: SitemapUrl[] = []
  let pages = 1
  try {
    for (let page = 1; page <= pages; page++) {
      const data = await featuredApi.getPublicList({
        page,
        page_size: 100,
        ...(category ? { category } : {})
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
