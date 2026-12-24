// 生产构建快照加载器：从公开后端 API 拉取产品/精选/案例完整数据，逐项 Zod 校验。
// 任何请求超时、非 2xx、非法 JSON、schema 不符或枚举不完整都会抛出 SnapshotLoadError。
import { z } from 'zod'
import type { PortalBuildConfig } from '../config/env'
import { portalLocales, type PortalLocale } from '../i18n/locale'
import { SnapshotLoadError } from './errors'
import { formatZodIssues } from './issues'
import { normalizeSnapshot, type PortalSnapshot } from './normalize'
import {
  caseCollectionSchema,
  featuredArticleSchema,
  featuredListResponseSchema,
  productSchema,
  type RawCaseCollection,
  type RawCaseStory,
  type RawFeaturedArticle,
  type RawProduct
} from './schema'

export type FetchLike = (input: string | URL | Request, init?: RequestInit) => Promise<Response>

export interface ApiSnapshotDeps {
  fetch?: FetchLike
  generatedAt?: string
  concurrency?: number
}

function envelopeSchema<T extends z.ZodType>(data: T) {
  return z.object({
    code: z.literal(200),
    message: z.string().optional().default(''),
    data
  })
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

async function requestData<D extends z.ZodType>(
  fetchImpl: FetchLike,
  url: string,
  dataSchema: D,
  timeoutMs: number,
  label: string
): Promise<z.infer<D>> {
  const controller = new AbortController()
  let timedOut = false
  const timer = setTimeout(() => {
    timedOut = true
    controller.abort()
  }, timeoutMs)
  try {
    let response: Response
    try {
      response = await fetchImpl(url, { headers: { Accept: 'application/json' }, signal: controller.signal })
    } catch (error) {
      if (timedOut) throw new SnapshotLoadError(`[portal] snapshot request timed out after ${timeoutMs}ms: ${label} (${url})`, { cause: error })
      throw new SnapshotLoadError(`[portal] snapshot request failed: ${label} (${url}): ${errorMessage(error)}`, { cause: error })
    }
    if (!response.ok) {
      await response.body?.cancel().catch(() => {})
      throw new SnapshotLoadError(`[portal] snapshot request failed: ${label} (${url}) returned HTTP ${response.status}`)
    }
    let json: unknown
    try {
      json = await response.json()
    } catch (error) {
      if (timedOut) throw new SnapshotLoadError(`[portal] snapshot request timed out after ${timeoutMs}ms: ${label} (${url})`, { cause: error })
      throw new SnapshotLoadError(`[portal] snapshot response is not valid JSON: ${label} (${url})`, { cause: error })
    }
    const parsed = envelopeSchema(dataSchema).safeParse(json)
    if (!parsed.success) {
      throw new SnapshotLoadError(`[portal] snapshot response failed validation: ${label} (${url}): ${formatZodIssues(parsed.error)}`)
    }
    const envelope = parsed.data as { code: 200; message: string; data: z.infer<D> }
    return envelope.data
  } finally {
    clearTimeout(timer)
  }
}

async function mapLimit<T, R>(items: T[], limit: number, worker: (item: T, index: number) => Promise<R>): Promise<R[]> {
  if (items.length === 0) return []
  const results = new Array<R>(items.length)
  let next = 0
  const workers = Array.from({ length: Math.min(Math.max(1, limit), items.length) }, async () => {
    while (true) {
      const index = next++
      if (index >= items.length) return
      results[index] = await worker(items[index]!, index)
    }
  })
  await Promise.all(workers)
  return results
}

function apiGet(base: string, path: string, query?: Record<string, string>): string {
  const url = base + path
  if (!query) return url
  const search = new URLSearchParams(query).toString()
  return search ? `${url}?${search}` : url
}

async function fetchProducts(fetchImpl: FetchLike, config: PortalBuildConfig, concurrency: number): Promise<RawProduct[]> {
  const list = await requestData(fetchImpl, apiGet(config.apiBase, '/api/portal/products'), z.array(productSchema), config.timeoutMs, 'products list')
  return mapLimit(list, concurrency, async summary => {
    const url = apiGet(config.apiBase, `/api/portal/products/${encodeURIComponent(summary.id)}`)
    const detail = await requestData(fetchImpl, url, productSchema, config.timeoutMs, `product ${summary.id}`)
    if (detail.id !== summary.id) {
      throw new SnapshotLoadError(`[portal] snapshot product detail mismatch: requested ${summary.id}, received ${detail.id}`)
    }
    return detail
  })
}

async function fetchFeaturedLocale(fetchImpl: FetchLike, config: PortalBuildConfig, locale: PortalLocale, concurrency: number): Promise<RawFeaturedArticle[]> {
  const seen = new Map<number, RawFeaturedArticle>()
  let page = 1
  let pages = 1
  let total: number | undefined
  while (page <= pages) {
    const url = apiGet(config.apiBase, '/api/featured-contents', { page: String(page), page_size: '100', language: locale, sort: 'latest' })
    const result = await requestData(fetchImpl, url, featuredListResponseSchema, config.timeoutMs, `featured content ${locale} page ${page}`)
    if (result.page !== page) {
      throw new SnapshotLoadError(`[portal] snapshot featured pagination mismatch for ${locale}: requested page ${page}, received ${result.page}`)
    }
    total ??= result.total
    if (result.items.length === 0 && page <= result.pages && result.total > 0) {
      throw new SnapshotLoadError(`[portal] snapshot featured content ${locale} page ${page} returned no items while ${result.pages} pages expected (enumerated ${seen.size} of ${result.total})`)
    }
    for (const item of result.items) {
      if (item.language !== locale) {
        throw new SnapshotLoadError(`[portal] snapshot featured content ${item.content_id} has language ${item.language}, expected ${locale}`)
      }
      if (seen.has(item.content_id)) {
        throw new SnapshotLoadError(`[portal] duplicate featured content_id ${item.content_id} in ${locale} list`)
      }
      seen.set(item.content_id, item)
    }
    pages = result.pages
    page += 1
    if (page > 1000) throw new SnapshotLoadError(`[portal] snapshot featured content ${locale} pagination exceeded 1000 pages`)
  }
  if (total !== undefined && seen.size !== total) {
    throw new SnapshotLoadError(`[portal] snapshot featured content ${locale} enumerated ${seen.size} of ${total} items from paginated list`)
  }
  const summaries = [...seen.values()]
  return mapLimit(summaries, concurrency, async summary => {
    const url = apiGet(config.apiBase, `/api/featured-content/${summary.content_id}`, { no_view: '1' })
    const detail = await requestData(fetchImpl, url, featuredArticleSchema, config.timeoutMs, `featured detail ${summary.content_id}`)
    if (detail.content_id !== summary.content_id) {
      throw new SnapshotLoadError(`[portal] snapshot featured detail mismatch: requested ${summary.content_id}, received ${detail.content_id}`)
    }
    if (detail.language !== locale) {
      throw new SnapshotLoadError(`[portal] snapshot featured content ${summary.content_id} returned language ${detail.language}, expected ${locale}`)
    }
    return detail
  })
}

async function fetchCases(fetchImpl: FetchLike, config: PortalBuildConfig, concurrency: number): Promise<{ items: RawCaseStory[]; filters: Record<string, string[]>; industries: RawCaseCollection['industries'] }> {
  const list = await requestData(fetchImpl, apiGet(config.apiBase, '/api/portal/cases', { sitemap: '1' }), caseCollectionSchema, config.timeoutMs, 'cases list')
  const slugs = new Set<string>()
  const codes = new Set<string>()
  for (const summary of list.items) {
    if (summary.kind !== 'case') throw new SnapshotLoadError(`[portal] snapshot cases list contains unsupported kind ${summary.kind} for ${summary.code}`)
    if (slugs.has(summary.data.slug)) throw new SnapshotLoadError(`[portal] duplicate case slug ${summary.data.slug} in cases list`)
    if (codes.has(summary.code)) throw new SnapshotLoadError(`[portal] duplicate case code ${summary.code} in cases list`)
    slugs.add(summary.data.slug)
    codes.add(summary.code)
  }
  const items = await mapLimit(list.items, concurrency, async summary => {
    const slug = summary.data.slug
    const url = apiGet(config.apiBase, `/api/portal/cases/${encodeURIComponent(slug)}`)
    const detail = await requestData(fetchImpl, url, caseCollectionSchema, config.timeoutMs, `case ${slug}`)
    if (detail.items.length !== 1) {
      throw new SnapshotLoadError(`[portal] snapshot case ${slug}: expected exactly 1 item, received ${detail.items.length}`)
    }
    const story = detail.items[0]!
    if (story.data.slug !== slug) {
      throw new SnapshotLoadError(`[portal] snapshot case detail mismatch: requested ${slug}, received ${story.data.slug}`)
    }
    return story
  })
  const filters = await requestData(fetchImpl, apiGet(config.apiBase, '/api/portal/case-filters'), caseCollectionSchema, config.timeoutMs, 'case filters')
  return {
    items,
    filters: filters.filters,
    industries: filters.industries.length ? filters.industries : list.industries
  }
}

export async function loadSnapshotFromApi(config: PortalBuildConfig, deps: ApiSnapshotDeps = {}): Promise<PortalSnapshot> {
  if (!config.apiBase) throw new SnapshotLoadError('[portal] API snapshot mode requires PORTAL_API_BASE')
  const fetchImpl = deps.fetch ?? globalThis.fetch
  if (typeof fetchImpl !== 'function') throw new SnapshotLoadError('[portal] no fetch implementation available for API snapshot mode')
  const concurrency = Math.max(1, Math.min(12, Math.trunc(deps.concurrency ?? 6) || 6))
  const generatedAt = deps.generatedAt ?? new Date().toISOString()
  const [products, featuredLists, cases] = await Promise.all([
    fetchProducts(fetchImpl, config, concurrency),
    Promise.all(portalLocales.map(locale => fetchFeaturedLocale(fetchImpl, config, locale, concurrency))),
    fetchCases(fetchImpl, config, concurrency)
  ])
  const [zh, en, ru] = featuredLists
  const raw = {
    version: 1 as const,
    generatedAt,
    source: 'api' as const,
    products,
    featured: { zh: zh!, en: en!, ru: ru! },
    cases: { items: cases.items, filters: cases.filters, industries: cases.industries }
  }
  return normalizeSnapshot(raw, config)
}