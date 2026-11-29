// sitemap 静态路由清单（纯数据，便于单测；不含后端动态文章）。
// 分类归档页从登记表生成，新增条目不用再改这里。
import { featuredCategoryKeys } from '~/api/featured'

export interface SitemapUrl {
  loc: string
  lastmod?: string
}

export const STATIC_URLS: SitemapUrl[] = [
  { loc: '/' },
  { loc: '/news' },
  ...featuredCategoryKeys.map((key) => ({ loc: `/news/${key}` }))
]
