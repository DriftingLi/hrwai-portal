import type { PortalBuildConfig } from '../config/env'
import { productCategory } from '../catalog/taxonomy'
import { portalLocales } from '../i18n/locale'
import { resolveMediaUrl, type MediaBases } from '../media/resolve-media'
import { SnapshotLoadError } from './errors'
import { formatZodIssues } from './issues'
import { portalSnapshotSchema, type RawFeaturedArticle, type RawPortalSnapshot, type RawProduct } from './schema'

export type PortalSnapshot = RawPortalSnapshot

function resolveProduct(product: RawProduct, bases: MediaBases): RawProduct {
  return {
    ...product,
    image: resolveMediaUrl(product.image, bases),
    images: product.images?.map(url => resolveMediaUrl(url, bases)),
    detail_images: product.detail_images
      ? Object.fromEntries(Object.entries(product.detail_images).map(([key, urls]) => [key, urls.map(url => resolveMediaUrl(url, bases))]))
      : undefined
  }
}

function resolveArticle(article: RawFeaturedArticle, bases: MediaBases): RawFeaturedArticle {
  return {
    ...article,
    cover_image: resolveMediaUrl(article.cover_image, bases),
    docx_url: resolveMediaUrl(article.docx_url, bases)
  }
}

function assertSnapshotComplete(snapshot: PortalSnapshot): void {
  const errors: string[] = []
  if (snapshot.products.length === 0) errors.push('no published products')
  const productIds = new Set<string>()
  for (const product of snapshot.products) {
    if (productIds.has(product.id)) errors.push(`duplicate product id ${product.id}`)
    productIds.add(product.id)
    if (!productCategory(product.category)) errors.push(`unknown product category "${product.category}" on product ${product.id}`)
  }
  const featuredIds = new Set<number>()
  for (const locale of portalLocales) {
    const articles = snapshot.featured[locale]
    if (articles.length === 0) errors.push(`no featured content for locale ${locale}`)
    for (const article of articles) {
      if (article.language !== locale) errors.push(`featured content ${article.content_id} has language ${article.language} in ${locale} bucket`)
      if (featuredIds.has(article.content_id)) errors.push(`duplicate featured content_id ${article.content_id}`)
      featuredIds.add(article.content_id)
    }
  }
  if (snapshot.cases.items.length === 0) errors.push('no published cases')
  const caseCodes = new Set<string>()
  const caseSlugs = new Set<string>()
  for (const story of snapshot.cases.items) {
    if (story.code && caseCodes.has(story.code)) errors.push(`duplicate case code ${story.code}`)
    caseCodes.add(story.code)
    if (caseSlugs.has(story.data.slug)) errors.push(`duplicate case slug ${story.data.slug}`)
    caseSlugs.add(story.data.slug)
    if (story.kind !== 'case') errors.push(`unsupported showcase kind "${story.kind}" for ${story.code}`)
  }
  if (errors.length) throw new SnapshotLoadError(`[portal] snapshot is invalid or incomplete: ${errors.join('; ')}`)
}

/**
 * 校验原始快照（fixture 或 API 聚合结果）、解析媒体地址、检查必需数据完整性。
 * 任何结构/必需数据问题都抛出 SnapshotLoadError，调用方不得吞掉后继续构建。
 */
export function normalizeSnapshot(raw: unknown, config: PortalBuildConfig): PortalSnapshot {
  const parsed = portalSnapshotSchema.safeParse(raw)
  if (!parsed.success) {
    throw new SnapshotLoadError(`[portal] snapshot is invalid: ${formatZodIssues(parsed.error)}`)
  }
  const bases: MediaBases = { apiBase: config.apiBase, mediaBase: config.mediaBase }
  const snapshot: PortalSnapshot = {
    ...parsed.data,
    products: parsed.data.products.map(product => resolveProduct(product, bases)),
    featured: {
      zh: parsed.data.featured.zh.map(article => resolveArticle(article, bases)),
      en: parsed.data.featured.en.map(article => resolveArticle(article, bases)),
      ru: parsed.data.featured.ru.map(article => resolveArticle(article, bases))
    },
    cases: {
      ...parsed.data.cases,
      items: parsed.data.cases.items.map(story => ({
        ...story,
        models: story.models.map(model => resolveProduct(model, bases))
      }))
    }
  }
  assertSnapshotComplete(snapshot)
  return snapshot
}