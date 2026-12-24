// 从单一构建快照派生页面 props / 静态索引 / sitemap 所需的纯数据视图。
import type { PortalBuildConfig } from '../config/env'
import type { PortalProduct } from '../catalog/types'
import { homeCovers } from '../catalog/covers'
import { productCategoryContains, productCategoryTrail } from '../catalog/taxonomy'
import { featuredArticlePath } from '../content/featured'
import { extractToc, renderMarkdown, type TocItem } from '../content/markdown'
import { portalLocales, type PortalLocale } from '../i18n/locale'
import { resolveHtmlMediaUrls } from '../media/resolve-media'
import type { PortalSnapshot } from './normalize'
import type { RawCaseStory, RawFeaturedArticle } from './schema'

export type FeaturedSummary = Omit<RawFeaturedArticle, 'content' | 'content_type' | 'docx_url'>

export interface FeaturedArchiveOptions {
  category?: string
  sort?: 'latest' | 'hot'
  page?: number
  pageSize?: number
}

export interface FeaturedArchiveResult {
  items: FeaturedSummary[]
  page: number
  pages: number
  total: number
  sort: 'latest' | 'hot'
}

export interface FeaturedDetailView extends RawFeaturedArticle {
  related: FeaturedSummary[]
  prev: FeaturedSummary | null
  next: FeaturedSummary | null
  canonicalPath: string
  renderedContent: string
  toc: TocItem[]
  docxUrl?: string
}

export interface ProductCatalogScope {
  scope: string
  thumbnails: Record<string, string>
  models: Record<string, PortalProduct[]>
  counts: Record<string, number>
}

export interface CasesQuery {
  type?: string
  country?: string
  industry?: string
  category?: string
  q?: string
  page?: number
  pageSize?: number
}

export interface CasesQueryResult {
  items: RawCaseStory[]
  page: number
  pages: number
  total: number
}

export function toFeaturedSummary(article: RawFeaturedArticle): FeaturedSummary {
  const { content: _content, content_type: _contentType, docx_url: _docxUrl, ...summary } = article
  return summary
}

function timeValue(value?: string | null): number | null {
  if (!value) return null
  const parsed = Date.parse(value)
  return Number.isNaN(parsed) ? null : parsed
}

/** 最新排序：published_at DESC, content_id DESC（与后端 latest 一致）。 */
export function compareFeaturedLatest(a: RawFeaturedArticle, b: RawFeaturedArticle): number {
  const left = timeValue(a.published_at)
  const right = timeValue(b.published_at)
  if (left !== right) {
    if (left === null) return 1
    if (right === null) return -1
    return right - left
  }
  return b.content_id - a.content_id
}

export function compareFeaturedHot(a: RawFeaturedArticle, b: RawFeaturedArticle): number {
  return b.view_count - a.view_count || compareFeaturedLatest(a, b)
}

export function featuredList(snapshot: PortalSnapshot, locale: PortalLocale): FeaturedSummary[] {
  return [...snapshot.featured[locale]].sort(compareFeaturedLatest).map(toFeaturedSummary)
}

export function featuredListHot(snapshot: PortalSnapshot, locale: PortalLocale): FeaturedSummary[] {
  return [...snapshot.featured[locale]].sort(compareFeaturedHot).map(toFeaturedSummary)
}

function positiveInt(value: number | undefined, fallback: number): number {
  return Number.isInteger(value) && (value as number) > 0 ? value as number : fallback
}

interface Paginated<T> {
  items: T[]
  page: number
  pages: number
  total: number
}

/** 归档与案例共用的分页切片规则：page/pageSize 必须是正整数，空集合的 pages 为 0。 */
function paginate<T>(items: T[], options: { page?: number; pageSize?: number }, defaultPageSize: number): Paginated<T> {
  const page = positiveInt(options.page, 1)
  const pageSize = positiveInt(options.pageSize, defaultPageSize)
  const total = items.length
  const pages = total === 0 ? 0 : Math.ceil(total / pageSize)
  return {
    items: items.slice((page - 1) * pageSize, page * pageSize),
    page,
    pages,
    total
  }
}

export function featuredArchive(snapshot: PortalSnapshot, locale: PortalLocale, options: FeaturedArchiveOptions = {}): FeaturedArchiveResult {
  const sort = options.sort === 'hot' ? 'hot' : 'latest'
  const ordered = sort === 'hot' ? featuredListHot(snapshot, locale) : featuredList(snapshot, locale)
  const filtered = options.category ? ordered.filter(item => item.category === options.category) : ordered
  return {
    ...paginate(filtered, options, 9),
    sort
  }
}

export function featuredDetail(snapshot: PortalSnapshot, id: number, config: PortalBuildConfig): FeaturedDetailView | undefined {
  let article: RawFeaturedArticle | undefined
  for (const locale of portalLocales) {
    article = snapshot.featured[locale].find(item => item.content_id === id)
    if (article) break
  }
  if (!article) return undefined
  const ordered = [...snapshot.featured[article.language]].sort(compareFeaturedLatest)
  const index = ordered.findIndex(item => item.content_id === id)
  const related = ordered
    .filter(item => item.content_id !== id && item.category === article!.category)
    .slice(0, 5)
    .map(toFeaturedSummary)
  const prev = index > 0 ? toFeaturedSummary(ordered[index - 1]!) : null
  const next = index >= 0 && index < ordered.length - 1 ? toFeaturedSummary(ordered[index + 1]!) : null
  const isDocx = article.content_type === 'docx' && Boolean(article.docx_url)
  let renderedContent = ''
  let toc: TocItem[] = []
  if (!isDocx) {
    renderedContent = resolveHtmlMediaUrls(renderMarkdown(article.content), { apiBase: config.apiBase, mediaBase: config.mediaBase })
    toc = extractToc(renderedContent)
  }
  return {
    ...article,
    related,
    prev,
    next,
    canonicalPath: featuredArticlePath(article),
    renderedContent,
    toc,
    docxUrl: article.docx_url || undefined
  }
}

export function productCounts(products: PortalProduct[]): Record<string, number> {
  const counts: Record<string, number> = {}
  for (const product of products) counts[product.category] = (counts[product.category] ?? 0) + 1
  return counts
}

export function productCovers(products: PortalProduct[]): Record<string, string> {
  return homeCovers(products)
}

export function buildProductCatalogScope(products: PortalProduct[], scopeKey: string): ProductCatalogScope {
  const result: ProductCatalogScope = { scope: scopeKey, thumbnails: {}, models: {}, counts: {} }
  for (const product of products) {
    if (!productCategoryContains(scopeKey, product.category)) continue
    (result.models[product.category] ??= []).push(product)
    result.counts[product.category] = (result.counts[product.category] ?? 0) + 1
    if (!product.image) continue
    for (const node of productCategoryTrail(product.category)) result.thumbnails[node.key] ??= product.image
  }
  return result
}

function compareCaseRank(a: RawCaseStory, b: RawCaseStory): number {
  return (a.data.rank - b.data.rank) || a.code.localeCompare(b.code)
}

function cloneCaseSummary(story: RawCaseStory): RawCaseStory {
  const languages = Object.fromEntries(
    Object.entries(story.data.languages).map(([locale, language]) => [locale, { ...language, blocks: {} }])
  )
  return { ...story, data: { ...story.data, blocks: [], languages } }
}

export function caseSummaries(snapshot: PortalSnapshot): RawCaseStory[] {
  return [...snapshot.cases.items].sort(compareCaseRank).map(cloneCaseSummary)
}

export function featuredCaseSummaries(snapshot: PortalSnapshot): RawCaseStory[] {
  return caseSummaries(snapshot).filter(story => story.data.featured).slice(0, 3)
}

export function caseDetail(snapshot: PortalSnapshot, slug: string): RawCaseStory | undefined {
  return snapshot.cases.items.find(story => story.data.slug === slug)
}

export function casesForProduct(snapshot: PortalSnapshot, code: string): RawCaseStory[] {
  return caseSummaries(snapshot).filter(story => story.data.products.includes(code)).slice(0, 3)
}

export function casesForSolution(snapshot: PortalSnapshot, slug: string): RawCaseStory[] {
  return caseSummaries(snapshot).filter(story => story.data.industries.includes(slug)).slice(0, 3)
}

/** 静态案例索引查询：对应旧 /api/portal/cases 的筛选/搜索/分页语义（每页 12 条）。 */
export function queryCases(summaries: RawCaseStory[], query: CasesQuery = {}): CasesQueryResult {
  const keyword = (query.q ?? '').trim().toLowerCase()
  const filtered = summaries.filter(story => {
    const data = story.data
    if (query.type && data.type !== query.type) return false
    if (query.country && data.country !== query.country) return false
    if (query.industry && !data.industries.includes(query.industry)) return false
    if (query.category && !data.categories.some(category => productCategoryContains(query.category!, category))) return false
    if (!keyword) return true
    const haystack = [
      story.code,
      ...story.models.flatMap(model => [model.model ?? '', model.model_i18n?.zh ?? '']),
      ...Object.values(data.languages).flatMap(language => [language.title, language.summary])
    ].join(' ').toLowerCase()
    return haystack.includes(keyword)
  })
  return paginate(filtered, query, 12)
}
