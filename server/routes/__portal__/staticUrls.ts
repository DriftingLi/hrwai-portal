import { featuredCategoryKeys } from '~/api/featured'
import { archivePaths, homePaths } from '~/utils/portalLocale'

export interface SitemapUrl {
  loc: string
  lastmod?: string
}

export const STATIC_URLS: SitemapUrl[] = [
  { loc: homePaths.zh },
  { loc: homePaths.en },
  { loc: archivePaths.zh },
  { loc: archivePaths.en },
  ...featuredCategoryKeys.map((key) => ({ loc: archivePaths.zh + '/' + key }))
]
