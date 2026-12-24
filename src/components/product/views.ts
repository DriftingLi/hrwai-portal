// 产品目录/详情页面 props -> Vue island props 的构建期适配（Astro 路由组件与单测共用）。
import type { ProductCategory, ProductCategoryNode } from '../../catalog/taxonomy'
import type { PortalProduct, RichDocument } from '../../catalog/types'
import type { productCatalogLabels } from '../../i18n/copy'
import type { PortalLocale } from '../../i18n/locale'
import type { MediaBases } from '../../media/resolve-media'
import {
  buildProductCatalogPageProps, buildProductDetailPageProps,
  type Crumb, type ProductCatalogPageProps, type ProductCatalogRouteParams, type ProductDetailPageProps
} from '../../snapshot/page-props'
import type { ProductCatalogScope } from '../../snapshot/derive'
import type { PortalContext } from '../../snapshot/runtime'
import type { RawIndustry } from '../../snapshot/schema'
import type { StorySectionGroup } from '../showcase/types'
import { productStoryGroups } from '../showcase/relations'
import type { CatalogVariant } from './catalog-query'

export interface ProductCatalogView {
  locale: PortalLocale
  copy: (typeof productCatalogLabels)[PortalLocale]
  variant: CatalogVariant
  activeKey: string
  active: ProductCategory
  primary?: ProductCategory
  node?: ProductCategory
  title: string
  isCategoryPage: boolean
  scopeData: ProductCatalogScope
  children: ProductCategoryNode[]
  ownModels: PortalProduct[]
  counts: Record<string, number>
  thumbnails: Record<string, string>
  paths: Record<PortalLocale, string>
  breadcrumbs: Crumb[]
  catalogPath: string
  legacyScope: string
}

export interface ProductDetailView {
  locale: PortalLocale
  code: string
  product: PortalProduct
  title: string
  name: string
  model: string
  description: string
  rich?: RichDocument
  gallery: string[]
  detailImages: string[]
  catalogPath: string
  storyGroups: StorySectionGroup[]
  industries: RawIndustry[]
  bases: MediaBases
}

export function mediaBases(ctx: PortalContext): MediaBases {
  return { apiBase: ctx.config.apiBase, mediaBase: ctx.config.mediaBase }
}

export function catalogRouteView(ctx: PortalContext, locale: PortalLocale, params: ProductCatalogRouteParams): { props: ProductCatalogPageProps; view: ProductCatalogView } {
  const props = buildProductCatalogPageProps(ctx, locale, params)
  const legacyScope = params.variant === 'group' ? params.group : params.variant === 'category' ? params.category : ''
  const view: ProductCatalogView = {
    locale,
    copy: props.copy,
    variant: props.variant,
    activeKey: props.activeKey,
    active: props.active,
    ...(props.primary ? { primary: props.primary } : {}),
    ...(props.node ? { node: props.node } : {}),
    title: props.title,
    isCategoryPage: props.isCategoryPage,
    scopeData: props.scopeData,
    children: props.children,
    ownModels: props.ownModels,
    counts: props.counts,
    thumbnails: props.thumbnails,
    paths: props.paths,
    breadcrumbs: props.breadcrumbs,
    catalogPath: props.catalogPath,
    legacyScope: legacyScope ?? '',
  }
  return { props, view }
}

export function productDetailRouteView(ctx: PortalContext, locale: PortalLocale, code: string): { props: ProductDetailPageProps; view: ProductDetailView } | undefined {
  const props = buildProductDetailPageProps(ctx, locale, code)
  if (!props) return undefined
  const view: ProductDetailView = {
    locale,
    code: props.code,
    product: props.product,
    title: props.title,
    name: props.name,
    model: props.model,
    description: props.description,
    ...(props.rich ? { rich: props.rich } : {}),
    gallery: props.gallery,
    detailImages: props.detailImages,
    catalogPath: props.catalogPath,
    storyGroups: productStoryGroups(props.product.category, props.relatedCases),
    industries: ctx.snapshot.cases.industries,
    bases: mediaBases(ctx),
  }
  return { props, view }
}
