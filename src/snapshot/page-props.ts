// 静态页面 props 派生：全部数据来自同一份构建快照 + 纯配置，页面文件只负责渲染。
import type { PortalBuildConfig } from '../config/env'
import { equipmentImage, heroEquipmentId } from '../catalog/equipment'
import { productCategoryHref } from '../catalog/helpers'
import {
  productCatalogCategories,
  productCatalogEntry,
  productCategory,
  productCategoryContains,
  productCategoryName,
  productCategoryTree,
  productCategoryTrail,
  type ProductCategory,
  type ProductCategoryNode
} from '../catalog/taxonomy'
import type { PortalProduct, RichDocument } from '../catalog/types'
import { categoryLabel, featuredArticleCategoryLabel, featuredCategoryKeys, isHiddenFeaturedCategory } from '../content/featured'
import { storyInfo, storyLabels, storyMediaUrl, storyURL, type Story } from '../content/showcase'
import { solutionTile } from '../content/solution-tiles'
import { solutions } from '../content/solutions'
import { newsCopyWithLocale, portalIdentity, productCatalogCopyWithLocale } from '../i18n/copy'
import {
  archivePaths,
  homePaths,
  localeMetadata,
  portalLocales,
  productCatalogPaths,
  buybackPaths,
  productCategoryPath,
  productNodePath,
  productPath,
  type PortalLocale
} from '../i18n/locale'
import { toAbsoluteUrl } from '../media/resolve-media'
import { seoDescription } from '../seo/description'
import { formatDocumentTitle, type SeoHeadInput } from '../seo/head'
import { buildSiteUrl } from '../seo/site-url'
import { portalLogo } from '../site/brand'
import { heroFontPreloads } from '../site/fonts'
import { heroAvif, portalHeroPreload, portalHeroSlides } from '../site/hero'
import {
  buildProductCatalogScope,
  caseDetail,
  casesForProduct,
  casesForSolution,
  featuredArchive,
  featuredCaseSummaries,
  featuredDetail,
  featuredList,
  productCounts,
  productCovers,
  queryCases,
  caseSummaries,
  type FeaturedDetailView,
  type FeaturedSummary,
  type ProductCatalogScope
} from './derive'
import type { PortalContext } from './runtime'
import type { RawCaseStory, RawIndustry } from './schema'
import type { StaticRoute } from './routes'

export interface Crumb { name: string; path: string }

export interface BasePageProps {
  locale: PortalLocale
  identity: (typeof portalIdentity)[PortalLocale]
  metadata: (typeof localeMetadata)[PortalLocale]
  site: PortalBuildConfig
  seo: SeoHeadInput
}

export interface HomePageProps extends BasePageProps {
  homePath: string
  archivePath: string
  catalogPath: string
  counts: Record<string, number>
  covers: Record<string, string>
  categories: ProductCategory[]
  featured: FeaturedSummary[]
  featuredCases: RawCaseStory[]
  solutions: typeof solutions
}

export interface NewsArchivePageProps extends BasePageProps {
  homePath: string
  archivePath: string
  catalogPath: string
  copy: ReturnType<typeof newsCopyWithLocale>
  title: string
  description: string
  category?: string
  items: FeaturedSummary[]
  page: number
  pages: number
  total: number
  sort: 'latest' | 'hot'
}

export interface ArticlePageProps extends BasePageProps {
  article: FeaturedDetailView
  isDocx: boolean
  copy: ReturnType<typeof newsCopyWithLocale>
  categoryLabel: string
}

export type ProductCatalogRouteParams =
  | { variant: 'index' }
  | { variant: 'category'; category: string }
  | { variant: 'group'; group: string }
  | { variant: 'node'; primary: string; node: string }

export interface ProductCatalogPageProps extends BasePageProps {
  homePath: string
  catalogPath: string
  copy: ReturnType<typeof productCatalogCopyWithLocale>
  variant: ProductCatalogRouteParams['variant']
  activeKey: string
  active: ProductCategory
  primary?: ProductCategory
  node?: ProductCategory
  title: string
  description: string
  isCategoryPage: boolean
  scopeData: ProductCatalogScope
  children: ProductCategoryNode[]
  ownModels: PortalProduct[]
  counts: Record<string, number>
  thumbnails: Record<string, string>
  paths: Record<PortalLocale, string>
  canonicalPath: string
  breadcrumbs: Crumb[]
}

export interface ProductDetailPageProps extends BasePageProps {
  homePath: string
  catalogPath: string
  code: string
  product: PortalProduct,
  category?: ProductCategory
  categoryTrail: ProductCategory[]
  title: string
  name: string
  model: string
  description: string
  rich?: RichDocument
  gallery: string[]
  detailImages: string[]
  paths: Record<PortalLocale, string>
  canonicalPath: string
  breadcrumbs: Crumb[]
  relatedCases: RawCaseStory[]
}

export interface CasesIndexPageProps extends BasePageProps {
  homePath: string
  catalogPath: string
  title: string
  description: string
  cover: string
  items: RawCaseStory[]
  total: number
  pages: number
  page: number
  filters: Record<string, string[]>
  industries: RawIndustry[]
  labels: ReturnType<typeof storyLabels>
  paths: Record<PortalLocale, string>
  canonicalPath: string
}

export interface CaseDetailPageProps extends BasePageProps {
  homePath: string
  catalogPath: string
  story: RawCaseStory
  info: ReturnType<typeof storyInfo>
  labels: ReturnType<typeof storyLabels>
  title: string
  summary: string
  description: string
  coverUrl: string
  paths: Record<PortalLocale, string>
  canonicalPath: string
  relatedSolutions: Story[]
}

export interface SolutionsIndexPageProps extends BasePageProps {
  homePath: string
  catalogPath: string
  title: string
  summary: string
  cover: string
  items: Story[]
  labels: ReturnType<typeof storyLabels>
  paths: Record<PortalLocale, string>
  canonicalPath: string
}

export interface SolutionDetailPageProps extends BasePageProps {
  homePath: string
  catalogPath: string
  story: Story
  info: ReturnType<typeof storyInfo>
  labels: ReturnType<typeof storyLabels>
  title: string
  summary: string
  description: string
  cover: string
  paths: Record<PortalLocale, string>
  canonicalPath: string
  relatedCases: RawCaseStory[]
}

export type AnyPageProps =
  | ReturnType<typeof buildBuybackPageProps>
  | HomePageProps
  | NewsArchivePageProps
  | ArticlePageProps
  | ProductCatalogPageProps
  | ProductDetailPageProps
  | CasesIndexPageProps
  | CaseDetailPageProps
  | SolutionsIndexPageProps
  | SolutionDetailPageProps

function base(ctx: PortalContext, locale: PortalLocale): Omit<BasePageProps, 'seo'> {
  return {
    locale,
    identity: portalIdentity[locale],
    metadata: localeMetadata[locale],
    site: ctx.config
  }
}

function breadcrumbJsonLd(items: Crumb[], siteUrl: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: buildSiteUrl(item.path, siteUrl)
    }))
  }
}

type PageSeoOptions = Omit<SeoHeadInput, 'locale' | 'canonicalPath' | 'alternates' | 'xDefaultPath' | 'robots' | 'twitterCard'> & {
  alternates?: Partial<Record<PortalLocale, string>>
  xDefaultPath?: string
  robots?: string
  twitterCard?: SeoHeadInput['twitterCard']
}

/**
 * 所有可索引页面的统一 SEO 头装配：
 * - 默认 robots 为 index,follow（案例/方案查询态由 island 在浏览器内临时切换为 noindex,follow，基础页保持可索引）；
 * - alternates 只能传真实存在的跨语言对应路径；x-default 默认取中文对应页；
 * - 没有跨语言对应页的单语页面（文章、中文资讯分类）不伪造他语 URL，只声明自身 hreflang 且 x-default 指向自身。
 */
function indexableSeo(locale: PortalLocale, canonicalPath: string, options: PageSeoOptions): SeoHeadInput {
  const alternates: Partial<Record<PortalLocale, string>> = options.alternates ?? { [locale]: canonicalPath }
  return {
    locale,
    title: options.title,
    description: options.description,
    canonicalPath,
    alternates,
    xDefaultPath: options.xDefaultPath ?? alternates.zh ?? canonicalPath,
    robots: options.robots ?? 'index,follow',
    twitterCard: options.twitterCard ?? 'summary_large_image',
    ...(options.ogType ? { ogType: options.ogType } : {}),
    ...(options.ogImage ? { ogImage: options.ogImage } : {}),
    ...(options.ogImageAlt ? { ogImageAlt: options.ogImageAlt } : {}),
    ...(options.jsonLd ? { jsonLd: options.jsonLd } : {}),
    ...(options.preloadFonts ? { preloadFonts: options.preloadFonts } : {}),
    ...(options.preloadImages ? { preloadImages: options.preloadImages } : {})
  }
}

function absoluteStoryUrl(id: string, file: string, config: PortalBuildConfig, siteUrl: string): string {
  return toAbsoluteUrl(storyMediaUrl(id, file, { apiBase: config.apiBase, mediaBase: config.mediaBase }), siteUrl)
}

export function buildBuybackPageProps(ctx: PortalContext, locale: PortalLocale) {
  const titles = { zh: '二手设备回收 · 叉车与工程机械估价', en: 'Sell your used equipment', ru: 'Выкуп подержанной техники' }
  const descriptions = {
    zh: '咨询二手叉车、挖掘机和装载机回收。单台出售或批量处置均可申请人工估价，查看设备拍照指南和回收流程。',
    en: 'Request a valuation for a used forklift, excavator, wheel loader or a whole fleet. See which photos to prepare and how the sale works.',
    ru: 'Закажите оценку погрузчика, экскаватора или целого парка техники. Узнайте, какие фотографии подготовить и как проходит выкуп.'
  }
  const seo: SeoHeadInput = {
    locale,
    canonicalPath: buybackPaths[locale],
    robots: 'index,follow',
    alternates: buybackPaths,
    xDefaultPath: buybackPaths.zh,
    title: formatDocumentTitle(titles[locale], locale),
    description: descriptions[locale],
    ogImage: '/images/hero-warehouse-1280.webp'
  }
  return { ...base(ctx, locale), seo }
}

export function buildHomePageProps(ctx: PortalContext, locale: PortalLocale): HomePageProps {
  const { snapshot } = ctx
  const identity = portalIdentity[locale]
  const common = base(ctx, locale)
  const featured = featuredList(snapshot, locale).slice(0, 6)
  const seo = indexableSeo(locale, homePaths[locale], {
    title: formatDocumentTitle('', locale),
    description: identity.description,
    alternates: homePaths,
    xDefaultPath: '/',
    ogType: 'website',
    ogImage: portalHeroSlides[0].src,
    preloadFonts: heroFontPreloads(locale),
    preloadImages: [{
      href: heroAvif.src,
      type: 'image/avif',
      imagesrcset: heroAvif.srcset,
      imagesizes: portalHeroPreload.sizes,
      fetchpriority: 'high'
    }]
  })
  return {
    ...common,
    homePath: homePaths[locale],
    archivePath: archivePaths[locale],
    catalogPath: productCatalogPaths[locale],
    counts: productCounts(snapshot.products),
    covers: productCovers(snapshot.products),
    categories: productCatalogCategories,
    featured,
    featuredCases: featuredCaseSummaries(snapshot),
    solutions,
    seo
  }
}

export function buildNewsArchivePageProps(
  ctx: PortalContext,
  locale: PortalLocale,
  options: { category?: string; page?: number; sort?: 'latest' | 'hot'; pageSize?: number } = {}
): NewsArchivePageProps {
  const { config, snapshot } = ctx
  if (options.category !== undefined) {
    if (locale !== 'zh' || isHiddenFeaturedCategory(options.category) || !(featuredCategoryKeys as readonly string[]).includes(options.category)) {
      throw new Error(`Unknown news category: ${options.category}`)
    }
  }
  const category = locale === 'zh' ? options.category : undefined
  const common = base(ctx, locale)
  const identity = portalIdentity[locale]
  const copy = newsCopyWithLocale(locale)
  const archive = featuredArchive(snapshot, locale, {
    category,
    page: options.page,
    sort: options.sort,
    pageSize: options.pageSize ?? 9
  })
  const title = category ? categoryLabel(category) : identity.featured
  const description = copy.archiveDescription
  const canonicalPath = category ? `${archivePaths[locale]}/${category}` : archivePaths[locale]
  const crumbs: Crumb[] = [
    { name: identity.name, path: homePaths[locale] },
    { name: identity.featured, path: archivePaths[locale] },
    ...(category ? [{ name: title, path: canonicalPath }] : [])
  ]
  const seo = indexableSeo(locale, canonicalPath, {
    title: formatDocumentTitle(title, locale),
    description,
    ...(category ? {} : { alternates: archivePaths, xDefaultPath: archivePaths.zh }),
    ogType: 'website',
    ogImage: equipmentImage(heroEquipmentId),
    jsonLd: [breadcrumbJsonLd(crumbs, config.siteUrl)]
  })
  return {
    ...common,
    homePath: homePaths[locale],
    archivePath: archivePaths[locale],
    catalogPath: productCatalogPaths[locale],
    copy,
    title,
    description,
    ...(category ? { category } : {}),
    ...archive,
    seo
  }
}

export function buildArticlePageProps(ctx: PortalContext, locale: PortalLocale, id: number): ArticlePageProps | undefined {
  const { config, snapshot } = ctx
  const article = featuredDetail(snapshot, id, config)
  if (!article || article.language !== locale) return undefined
  const common = base(ctx, locale)
  const identity = portalIdentity[locale]
  const copy = newsCopyWithLocale(locale)
  const description = seoDescription(article.summary)
  const imageSource = article.cover_image || equipmentImage(heroEquipmentId)
  const imageUrl = toAbsoluteUrl(imageSource, config.siteUrl)
  const published = article.published_at || article.created_at || ''
  const articleLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: article.title,
    description,
    image: imageUrl,
    datePublished: published,
    inLanguage: localeMetadata[locale].language,
    author: { '@type': 'Organization', name: identity.company },
    publisher: {
      '@type': 'Organization',
      name: identity.company,
      logo: buildSiteUrl(portalLogo, config.siteUrl)
    }
  }
  const seo = indexableSeo(locale, article.canonicalPath, {
    title: formatDocumentTitle(article.title, locale),
    description,
    ogType: 'article',
    ogImage: imageSource,
    jsonLd: [articleLd]
  })
  return {
    ...common,
    article,
    isDocx: article.content_type === 'docx' && Boolean(article.docxUrl),
    copy,
    categoryLabel: featuredArticleCategoryLabel(article),
    seo
  }
}

export function buildProductCatalogPageProps(
  ctx: PortalContext,
  locale: PortalLocale,
  params: ProductCatalogRouteParams
): ProductCatalogPageProps {
  const { config, snapshot } = ctx
  const common = base(ctx, locale)
  const identity = portalIdentity[locale]
  const copy = productCatalogCopyWithLocale(locale)
  let active: ProductCategory
  let nodeCategory: ProductCategory | undefined
  let primaryCategory: ProductCategory | undefined
  let scopeKey: string
  let title: string
  let isCategoryPage: boolean
  let paths: Record<PortalLocale, string>
  let breadcrumbs: Crumb[]
  if (params.variant === 'node') {
    const primary = productCatalogCategories.find(category => category.key === params.primary)
    const node = productCategory(params.node)
    if (!primary || !node || node.key === primary.key || !productCategoryContains(primary.key, node.key)) {
      throw new Error(`Unknown product category node: ${params.primary}/${params.node}`)
    }
    active = primary
    nodeCategory = node
    primaryCategory = primary
    scopeKey = node.key
    title = productCategoryName(node, locale)
    isCategoryPage = true
    paths = Object.fromEntries(portalLocales.map(key => [key, productNodePath(key, primary.key, node.key)])) as Record<PortalLocale, string>
    const trail = productCategoryTrail(node.key).slice(productCategoryTrail(primary.key).length - 1)
    breadcrumbs = [
      { name: identity.name, path: homePaths[locale] },
      { name: identity.products, path: productCatalogPaths[locale] },
      ...trail.map(item => ({ name: productCategoryName(item, locale), path: productCategoryHref(locale, item.key) }))
    ]
  } else {
    if (params.variant === 'category' && !productCategory(params.category)) {
      throw new Error(`Unknown product category: ${params.category}`)
    }
    const entry = productCatalogEntry({
      group: params.variant === 'group' ? params.group : undefined,
      category: params.variant === 'category' ? params.category : undefined
    })
    active = entry.primary
    primaryCategory = active
    scopeKey = active.key
    isCategoryPage = params.variant !== 'index'
    title = isCategoryPage ? productCategoryName(active, locale) : identity.products
    paths = isCategoryPage
      ? Object.fromEntries(portalLocales.map(key => [key, productCategoryPath(key, active.key)])) as Record<PortalLocale, string>
      : { ...productCatalogPaths }
    breadcrumbs = [
      { name: identity.name, path: homePaths[locale] },
      { name: identity.products, path: productCatalogPaths[locale] }
    ]
    if (isCategoryPage) {
      const trail = productCategoryTrail(active.key)
      const start = trail.findIndex(node => productCatalogCategories.some(primary => primary.key === node.key))
      for (const item of start === -1 ? [] : trail.slice(start)) {
        breadcrumbs.push({ name: productCategoryName(item, locale), path: productCategoryHref(locale, item.key) })
      }
    }
  }
  const scopeData = buildProductCatalogScope(snapshot.products as PortalProduct[], scopeKey)
  const children = productCategoryTree(scopeKey === active.key ? active.key : params.variant === 'node' ? params.node : active.key)
  const ownModels = scopeData.models[params.variant === 'node' ? params.node : active.key] ?? []
  const description = copy.description
  const canonicalPath = paths[locale]
  const seo = indexableSeo(locale, canonicalPath, {
    title: formatDocumentTitle(title, locale),
    description,
    alternates: paths,
    ogType: 'website',
    jsonLd: [breadcrumbJsonLd(breadcrumbs, config.siteUrl)]
  })
  return {
    ...common,
    homePath: homePaths[locale],
    catalogPath: productCatalogPaths[locale],
    copy,
    variant: params.variant,
    activeKey: active.key,
    active,
    ...(primaryCategory ? { primary: primaryCategory } : {}),
    ...(nodeCategory ? { node: nodeCategory } : {}),
    title,
    description,
    isCategoryPage,
    scopeData,
    children,
    ownModels,
    counts: scopeData.counts,
    thumbnails: scopeData.thumbnails,
    paths,
    canonicalPath,
    breadcrumbs,
    seo
  }
}

export function buildProductDetailPageProps(ctx: PortalContext, locale: PortalLocale, code: string): ProductDetailPageProps | undefined {
  const { config, snapshot } = ctx
  const product = snapshot.products.find(item => item.id === code)
  if (!product) return undefined
  const common = base(ctx, locale)
  const identity = portalIdentity[locale]
  const name = product.name[locale] || product.name.zh
  const model = product.model_i18n?.[locale] || product.model || ''
  const description = product.description_i18n?.[locale] || product.description || ''
  const rich = product.description_rich_i18n?.[locale] || (locale !== 'zh' && product.description_i18n?.[locale] ? undefined : product.description_rich)
  const gallery = product.images?.length ? product.images : [product.image]
  const localizedDetails = product.detail_images?.[locale]
  const detailImages = localizedDetails?.length ? localizedDetails : product.detail_images?.common ?? []
  const title = [name, model].filter(Boolean).join(' · ')
  const paths = Object.fromEntries(portalLocales.map(key => [key, productPath(key, code)])) as Record<PortalLocale, string>
  const category = productCategory(product.category)
  const categoryTrail = category ? productCategoryTrail(category.key) : []
  const categoryStart = categoryTrail.findIndex(node => productCatalogCategories.some(primary => primary.key === node.key))
  const breadcrumbs: Crumb[] = [
    { name: identity.name, path: homePaths[locale] },
    { name: identity.products, path: productCatalogPaths[locale] },
    ...(categoryStart === -1 ? [] : categoryTrail.slice(categoryStart).map(node => ({
      name: productCategoryName(node, locale),
      path: productCategoryHref(locale, node.key)
    }))),
    { name: title, path: paths[locale]! }
  ]
  const imageUrl = toAbsoluteUrl(product.image, config.siteUrl)
  const pageUrl = buildSiteUrl(paths[locale]!, config.siteUrl)
  const productLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name,
    sku: product.id,
    model: model || undefined,
    description: description || title,
    image: imageUrl,
    url: pageUrl,
    category: category ? productCategoryName(category, locale) : product.category
  }
  const seo = indexableSeo(locale, paths[locale]!, {
    title: formatDocumentTitle(title, locale),
    description: description || title,
    alternates: paths,
    xDefaultPath: paths.en,
    ogType: 'website',
    ogImage: imageUrl,
    jsonLd: [productLd, breadcrumbJsonLd(breadcrumbs, config.siteUrl)]
  })
  return {
    ...common,
    homePath: homePaths[locale],
    catalogPath: productCatalogPaths[locale],
    code,
    product: product as PortalProduct,
    ...(category ? { category } : {}),
    categoryTrail,
    title,
    name,
    model,
    description,
    ...(rich ? { rich } : {}),
    gallery,
    detailImages,
    paths,
    canonicalPath: paths[locale]!,
    breadcrumbs,
    relatedCases: casesForProduct(snapshot, code),
    seo
  }
}

export function buildCasesIndexPageProps(ctx: PortalContext, locale: PortalLocale): CasesIndexPageProps {
  const { config, snapshot } = ctx
  const common = base(ctx, locale)
  const identity = portalIdentity[locale]
  const labels = storyLabels(locale)
  const result = queryCases(caseSummaries(snapshot), {})
  const title = labels.case
  const description = labels.record
  const paths = Object.fromEntries(portalLocales.map(key => [key, storyURL(key, 'case')])) as Record<PortalLocale, string>
  const cover = '/images/case-nav/cases-hero.webp'
  const crumbs: Crumb[] = [
    { name: identity.name, path: homePaths[locale] },
    { name: title, path: paths[locale]! }
  ]
  const seo = indexableSeo(locale, paths[locale]!, {
    title: formatDocumentTitle(title, locale),
    description,
    alternates: paths,
    ogType: 'website',
    ogImage: cover,
    jsonLd: [breadcrumbJsonLd(crumbs, config.siteUrl)]
  })
  return {
    ...common,
    homePath: homePaths[locale],
    catalogPath: productCatalogPaths[locale],
    title,
    description,
    cover,
    ...result,
    filters: snapshot.cases.filters,
    industries: snapshot.cases.industries,
    labels,
    paths,
    canonicalPath: paths[locale]!,
    seo
  }
}

export function buildCaseDetailPageProps(ctx: PortalContext, locale: PortalLocale, slug: string): CaseDetailPageProps | undefined {
  const { config, snapshot } = ctx
  const story = caseDetail(snapshot, slug)
  if (!story) return undefined
  const common = base(ctx, locale)
  const labels = storyLabels(locale)
  const info = storyInfo(story as Story, locale)
  const title = info.title || labels.case
  const summary = info.summary
  const description = info.description || summary
  const coverAsset = info.media(story.data.banner || story.data.cover)
  const coverUrl = coverAsset ? storyMediaUrl(coverAsset, 'detail.jpg', { apiBase: config.apiBase, mediaBase: config.mediaBase }) : ''
  const paths = Object.fromEntries(portalLocales.map(key => [key, storyURL(key, 'case', slug)])) as Record<PortalLocale, string>
  const graph: object[] = [
    {
      '@type': 'Article',
      headline: title,
      image: coverUrl ? toAbsoluteUrl(coverUrl, config.siteUrl) : undefined,
      datePublished: story.publishedAt || undefined
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        [labels.home, homePaths[locale]],
        [labels.case, storyURL(locale, 'case')],
        [title, paths[locale]!]
      ].map(([name, path], index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name,
        item: buildSiteUrl(path!, config.siteUrl)
      }))
    }
  ]
  const video = Object.entries(story.media).find(([, media]) => media.video)
  if (video && summary) {
    graph.push({
      '@type': 'VideoObject',
      name: title,
      description: summary,
      thumbnailUrl: absoluteStoryUrl(video[0], 'thumb.jpg', config, config.siteUrl),
      uploadDate: story.publishedAt || undefined,
      contentUrl: absoluteStoryUrl(video[0], 'play.mp4', config, config.siteUrl)
    })
  }
  const seoTitle = info.seo || title
  const seo = indexableSeo(locale, paths[locale]!, {
    title: formatDocumentTitle(seoTitle, locale),
    description,
    alternates: paths,
    ogType: 'article',
    ...(coverUrl ? { ogImage: coverUrl } : {}),
    ogImageAlt: title,
    jsonLd: [{ '@context': 'https://schema.org', '@graph': graph }]
  })
  const relatedSolutions = solutions.filter(solution => story.data.industries.includes(solution.code)).slice(0, 3)
  return {
    ...common,
    homePath: homePaths[locale],
    catalogPath: productCatalogPaths[locale],
    story,
    info,
    labels,
    title,
    summary,
    description,
    coverUrl,
    paths,
    canonicalPath: paths[locale]!,
    relatedSolutions,
    seo
  }
}

export function buildSolutionsIndexPageProps(ctx: PortalContext, locale: PortalLocale): SolutionsIndexPageProps {
  const { config } = ctx
  const common = base(ctx, locale)
  const identity = portalIdentity[locale]
  const labels = storyLabels(locale)
  const title = labels.solution
  const summary = labels.intro
  const paths = Object.fromEntries(portalLocales.map(key => [key, storyURL(key, 'solution')])) as Record<PortalLocale, string>
  const first = solutions[0]!
  const cover = solutionTile(first.data.industries)?.cover ?? first.data.cover
  const crumbs: Crumb[] = [
    { name: identity.name, path: homePaths[locale] },
    { name: title, path: paths[locale]! }
  ]
  const seo = indexableSeo(locale, paths[locale]!, {
    title: formatDocumentTitle(title, locale),
    description: summary,
    alternates: paths,
    ogType: 'website',
    ogImage: cover,
    jsonLd: [breadcrumbJsonLd(crumbs, config.siteUrl)]
  })
  return {
    ...common,
    homePath: homePaths[locale],
    catalogPath: productCatalogPaths[locale],
    title,
    summary,
    cover,
    items: solutions,
    labels,
    paths,
    canonicalPath: paths[locale]!,
    seo
  }
}

export function buildSolutionDetailPageProps(ctx: PortalContext, locale: PortalLocale, slug: string): SolutionDetailPageProps | undefined {
  const { config, snapshot } = ctx
  const story = solutions.find(item => item.code === slug)
  if (!story) return undefined
  const common = base(ctx, locale)
  const labels = storyLabels(locale)
  const info = storyInfo(story, locale)
  const title = info.title
  const summary = info.summary
  const description = info.description || summary
  const cover = solutionTile(story.data.industries)?.cover ?? story.data.cover
  const paths = Object.fromEntries(portalLocales.map(key => [key, storyURL(key, 'solution', slug)])) as Record<PortalLocale, string>
  const graph: object[] = [
    {
      '@type': 'Article',
      headline: title,
      image: cover ? toAbsoluteUrl(cover, config.siteUrl) : undefined,
      datePublished: story.publishedAt || undefined
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        [labels.home, homePaths[locale]],
        [labels.solution, storyURL(locale, 'solution')],
        [title, paths[locale]!]
      ].map(([name, path], index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name,
        item: buildSiteUrl(path!, config.siteUrl)
      }))
    }
  ]
  const seo = indexableSeo(locale, paths[locale]!, {
    title: formatDocumentTitle(info.seo || title, locale),
    description,
    alternates: paths,
    ogType: 'article',
    ...(cover ? { ogImage: cover } : {}),
    ogImageAlt: title,
    jsonLd: [{ '@context': 'https://schema.org', '@graph': graph }]
  })
  return {
    ...common,
    homePath: homePaths[locale],
    catalogPath: productCatalogPaths[locale],
    story,
    info,
    labels,
    title,
    summary,
    description,
    cover,
    paths,
    canonicalPath: paths[locale]!,
    relatedCases: casesForSolution(snapshot, slug),
    seo
  }
}

export function buildPagePropsForRoute(ctx: PortalContext, route: StaticRoute): AnyPageProps | undefined {
  switch (route.kind) {
    case 'buyback':
      return buildBuybackPageProps(ctx, route.locale)
    case 'home':
      return buildHomePageProps(ctx, route.locale)
    case 'news-index':
      return buildNewsArchivePageProps(ctx, route.locale, {})
    case 'news-category':
      return buildNewsArchivePageProps(ctx, route.locale, { category: route.category })
    case 'article':
      return buildArticlePageProps(ctx, route.locale, route.id)
    case 'product-catalog':
      if (route.variant === 'node') return buildProductCatalogPageProps(ctx, route.locale, { variant: 'node', primary: route.primary!, node: route.node! })
      if (route.variant === 'category') return buildProductCatalogPageProps(ctx, route.locale, { variant: 'category', category: route.category! })
      if (route.variant === 'group') return buildProductCatalogPageProps(ctx, route.locale, { variant: 'group', group: route.group! })
      return buildProductCatalogPageProps(ctx, route.locale, { variant: 'index' })
    case 'product-detail':
      return buildProductDetailPageProps(ctx, route.locale, route.code)
    case 'cases-index':
      return buildCasesIndexPageProps(ctx, route.locale)
    case 'case-detail':
      return buildCaseDetailPageProps(ctx, route.locale, route.slug)
    case 'solutions-index':
      return buildSolutionsIndexPageProps(ctx, route.locale)
    case 'solution-detail':
      return buildSolutionDetailPageProps(ctx, route.locale, route.slug)
  }
}
