// 内容精选：多语言 URL、分类标签与公开响应契约（纯模块，Astro 构建期与 Vue islands 共用）。
import type { PortalLocale } from '../i18n/locale'

const legacyEnglishCategory = 'english'

/** 精选内容分类中文标签 */
export const featuredCategoryLabels: Record<string, string> = {
  company: '公司动态',
  industry: '行业新闻',
  product: '产品资讯',
  news: '政策法规'
}

/** 官网展示的中文分类（归档页路由 /news/[category] 用） */
export const featuredCategoryKeys = ['company', 'industry', 'product', 'news'] as const
export type FeaturedCategoryKey = typeof featuredCategoryKeys[number]

export function isHiddenFeaturedCategory(category: string): boolean {
  return category === 'exam' || category === 'notice'
}

/** 分类下拉选项（表单/页签用） */
export const featuredCategoryOptions = featuredCategoryKeys.map((key) => ({
  value: key,
  label: featuredCategoryLabels[key]
}))

/** 分类中文标签（未知分类回退「政策法规」，兼容旧 news 别名） */
export function categoryLabel(category: string): string {
  if (isHiddenFeaturedCategory(category)) return ''
  if (category === legacyEnglishCategory) return 'News'
  return featuredCategoryLabels[category] || '政策法规'
}

/** 列表项（不含 content 正文，与后端 featuredToListDict 口径一致） */
export interface FeaturedContent {
  content_id: number
  title: string
  summary: string
  cover_image: string
  category: string
  category_label: string
  language?: PortalLocale
  source: string
  status: number
  view_count: number
  sort_order: number
  created_at: string
  updated_at: string
  published_at?: string | null
}

/** 分页结果 */
export interface FeaturedPage {
  items: FeaturedContent[]
  page: number
  pages: number
  total: number
}

export interface FeaturedArticleRef { content_id: number; category: string; language?: PortalLocale }

/** 上/下一篇导航项 */
export interface FeaturedNav extends FeaturedArticleRef {
  title: string
  published_at?: string | null
  category_label?: string
}

/** 详情（含正文 markdown + 相关资讯 + 上/下一篇） */
export interface FeaturedDetail extends FeaturedContent {
  content: string
  /** 正文形态（2026-11）：markdown = 正文走 Markdown；docx = 导入的原始 Word */
  content_type?: string
  /** docx 正文的文件地址（仅 content_type=docx 时有值） */
  docx_url?: string
  related?: FeaturedContent[]
  prev?: FeaturedNav | null
  next?: FeaturedNav | null
}

/** 列表参数 */
export interface FeaturedListParams {
  page?: number
  page_size?: number
  category?: string
  language?: PortalLocale
  sort?: 'latest' | 'hot'
}

export function featuredArticlePath(item: FeaturedArticleRef): string {
  const language = item.language ?? (item.category === legacyEnglishCategory ? 'en' : 'zh')
  const prefix = language === 'zh' ? '' : '/' + language
  return `${prefix}/content/${item.content_id}`
}

export function featuredArticleCategoryLabel(item: Pick<FeaturedContent, 'category' | 'category_label' | 'language'>): string {
  if (isHiddenFeaturedCategory(item.category)) return ''
  if (item.language === 'ru') return item.category_label || 'Новости'
  if (item.language === 'en') return item.category_label || 'News'
  return categoryLabel(item.category)
}
