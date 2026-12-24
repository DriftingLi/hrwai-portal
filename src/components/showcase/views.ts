// 案例/方案页面 props -> ShowcasePage island props 的构建期适配（Astro 路由组件与单测共用）。
import type { PortalProduct } from '../../catalog/types'
import type { Story } from '../../content/showcase'
import type { PortalLocale } from '../../i18n/locale'
import type { MediaBases } from '../../media/resolve-media'
import {
  buildCaseDetailPageProps, buildCasesIndexPageProps, buildSolutionDetailPageProps, buildSolutionsIndexPageProps,
  type CaseDetailPageProps, type CasesIndexPageProps, type SolutionDetailPageProps, type SolutionsIndexPageProps
} from '../../snapshot/page-props'
import type { PortalContext } from '../../snapshot/runtime'
import type { RawIndustry } from '../../snapshot/schema'
import { mediaBases } from '../product/views'
import { relatedCasesForStory, solutionRelatedSolutions } from './relations'
import { buildSolutionGuideData, type SolutionGuideData } from './solution-guide-data'
import { asStory } from './story-adapter'

export type ShowcaseMode = 'case-index' | 'case-detail' | 'solution-index' | 'solution-detail'

export interface ShowcaseView {
  mode: ShowcaseMode
  locale: PortalLocale
  title: string
  summary: string
  description: string
  cover: string
  bases: MediaBases
  industries: RawIndustry[]
  filters?: Record<string, string[]>
  indexUrl?: string
  caseItems?: Story[]
  solutionItems?: Story[]
  total?: number
  pages?: number
  page?: number
  story?: Story
  relatedSolutions?: Story[]
  relatedCases?: Story[]
  guide?: SolutionGuideData
}

export function caseIndexRouteView(ctx: PortalContext, locale: PortalLocale): { props: CasesIndexPageProps; view: ShowcaseView } {
  const props = buildCasesIndexPageProps(ctx, locale)
  const view: ShowcaseView = {
    mode: 'case-index',
    locale,
    title: props.title,
    summary: props.description,
    description: props.description,
    cover: props.cover,
    bases: mediaBases(ctx),
    industries: ctx.snapshot.cases.industries,
    filters: props.filters,
    caseItems: props.items.map(asStory),
    total: props.total,
    pages: props.pages,
    page: props.page,
  }
  return { props, view }
}

export function caseDetailRouteView(ctx: PortalContext, locale: PortalLocale, slug: string): { props: CaseDetailPageProps; view: ShowcaseView } | undefined {
  const props = buildCaseDetailPageProps(ctx, locale, slug)
  if (!props) return undefined
  const view: ShowcaseView = {
    mode: 'case-detail',
    locale,
    title: props.title,
    summary: props.summary,
    description: props.description,
    cover: props.coverUrl,
    bases: mediaBases(ctx),
    industries: ctx.snapshot.cases.industries,
    story: asStory(props.story),
    relatedSolutions: props.relatedSolutions,
    relatedCases: relatedCasesForStory(ctx.snapshot, props.story).map(asStory),
  }
  return { props, view }
}

export function solutionsIndexRouteView(ctx: PortalContext, locale: PortalLocale): { props: SolutionsIndexPageProps; view: ShowcaseView } {
  const props = buildSolutionsIndexPageProps(ctx, locale)
  const view: ShowcaseView = {
    mode: 'solution-index',
    locale,
    title: props.title,
    summary: props.summary,
    description: props.summary,
    cover: props.cover,
    bases: mediaBases(ctx),
    industries: ctx.snapshot.cases.industries,
    solutionItems: props.items,
  }
  return { props, view }
}

export function solutionDetailRouteView(ctx: PortalContext, locale: PortalLocale, slug: string): { props: SolutionDetailPageProps; view: ShowcaseView } | undefined {
  const props = buildSolutionDetailPageProps(ctx, locale, slug)
  if (!props) return undefined
  const guide = buildSolutionGuideData(slug, locale, ctx.snapshot.products as unknown as PortalProduct[])
  if (!guide) return undefined
  const view: ShowcaseView = {
    mode: 'solution-detail',
    locale,
    title: props.title,
    summary: props.summary,
    description: props.description,
    cover: props.cover,
    bases: mediaBases(ctx),
    industries: ctx.snapshot.cases.industries,
    story: props.story,
    relatedSolutions: solutionRelatedSolutions(slug),
    relatedCases: props.relatedCases.map(asStory),
    guide,
  }
  return { props, view }
}
