// @vitest-environment node
import { expect, it } from 'vitest'
import type { PortalProduct } from '../../../catalog/types'
import { caseSummaries, queryCases } from '../../../snapshot/derive'
import { createPortalContext, type PortalContext } from '../../../snapshot/runtime'
import { queryCasesClient } from '../case-query'
import { showcaseQueryActive, showcaseRobots } from '../query-seo'
import {
  caseStoryGroups, productStoryGroups, relatedCasesForStory, solutionRelatedSolutions, solutionStoryGroups
} from '../relations'
import { buildSolutionGuideData } from '../solution-guide-data'
import { asStory } from '../story-adapter'
import {
  caseDetailRouteView, caseIndexRouteView, solutionDetailRouteView, solutionsIndexRouteView
} from '../views'

function fixtureContext(): Promise<PortalContext> {
  return createPortalContext({ PORTAL_SITE_URL: 'https://www.hrwai.cn', PORTAL_SNAPSHOT_MODE: 'fixture' })
}

it('client case query matches the build-time queryCases semantics', async () => {
  const ctx = await fixtureContext()
  const raw = caseSummaries(ctx.snapshot)
  const stories = raw.map(asStory)
  const queries = [
    {}, { type: 'delivery' }, { type: 'parts' }, { country: 'CL' }, { country: 'AE' },
    { industry: 'mining' }, { industry: 'warehousing' }, { category: 'excavators' },
    { category: 'mining-trucks' }, { category: 'loaders' }, { category: 'forklifts' },
    { q: 'NTE240' }, { q: '智利' }, { q: '  chile  ' }, { q: 'no-match' },
    { page: 1, pageSize: 1 }, { page: 2, pageSize: 1 }, { page: 99, pageSize: 2 },
    { type: 'delivery', page: 1, pageSize: 12 },
  ]
  for (const query of queries) {
    const expected = queryCases(raw, query)
    const actual = queryCasesClient(stories, query)
    expect(actual.total, JSON.stringify(query)).toBe(expected.total)
    expect(actual.page, JSON.stringify(query)).toBe(expected.page)
    expect(actual.pages, JSON.stringify(query)).toBe(expected.pages)
    expect(actual.items.map(story => story.code), JSON.stringify(query)).toEqual(expected.items.map(story => story.code))
  }
  expect(queryCasesClient(stories, { category: 'excavators' }).items.map(story => story.code)).toEqual(['case-002'])
  expect(queryCasesClient(stories, { q: 'NTE240' }).items.map(story => story.code)).toEqual(['case-001'])
})

it('keeps showcase base pages indexable while any legacy filter/page query is noindex,follow', () => {
  expect(showcaseRobots('case-index', '')).toBe('index,follow')
  expect(showcaseQueryActive('case-index', '')).toBe(false)
  for (const search of ['?page=2', '?page=1', '?type=delivery', '?country=CL', '?industry=mining', '?category=excavators', '?q=NTE240']) {
    expect(showcaseQueryActive('case-index', search), search).toBe(true)
    expect(showcaseRobots('case-index', search), search).toBe('noindex,follow')
  }
  expect(showcaseRobots('case-index', '?utm_source=x')).toBe('index,follow')
  expect(showcaseRobots('solution-index', '')).toBe('index,follow')
  expect(showcaseRobots('solution-index', '?industry=mining')).toBe('noindex,follow')
  expect(showcaseRobots('solution-index', '?type=delivery')).toBe('index,follow')
  expect(showcaseRobots('case-detail', '?page=2')).toBe('index,follow')
  expect(showcaseRobots('solution-detail', '?industry=mining')).toBe('index,follow')
})

it('builds solution guide groups and points from snapshot products', async () => {
  const ctx = await fixtureContext()
  const products = ctx.snapshot.products as unknown as PortalProduct[]
  const en = buildSolutionGuideData('mining', 'en', products)!
  expect(en.overview).toContain('crusher')
  expect(en.workflow).toBe(false)
  expect(en.groups.map(group => group.label)).toEqual(['Drilling', 'Haulage'])
  expect(en.groups.map(group => group.models.map(model => model.id))).toEqual([['zgyx-420ta-1'], ['nte240']])
  expect(en.points.map(point => point.key)).toEqual(['drill-rigs', 'mining-trucks', 'excavators'])
  expect(en.points[0]!.title).toBe('Drill Rigs')
  expect(en.points[0]!.description).toBeTruthy()
  expect(buildSolutionGuideData('unknown', 'en', products)).toBeUndefined()

  const ids = ['sy215c-s', '717gf', 'prd-000347', 'prd-000359', 'prd-000352', 'prd-000351',
    'prd-000357', 'prd-000348', 'prd-000358', 'prd-000355', 'prd-000361']
  const synthetic = ids.map(id => ({ id, category: 'excavators', image: '/sample.webp', model: id, name: { zh: id, en: id, ru: id } })) as unknown as PortalProduct[]
  const roads = buildSolutionGuideData('roads', 'zh', synthetic)!
  expect(roads.workflow).toBe(true)
  expect(roads.groups).toHaveLength(7)
  const indexes = roads.groups.map(group => [group.index, group.models.map(model => ids.indexOf(model.id))])
  expect(indexes).toEqual([[0, [0]], [1, [1]], [2, [2]], [3, [3, 4]], [4, [5, 6, 7]], [5, [8]], [6, [9]]])
  expect(roads.groups.every(group => Boolean(group.note))).toBe(true)
})

it('derives related cases, solutions and story section groups from the snapshot', async () => {
  const ctx = await fixtureContext()
  const summaries = caseSummaries(ctx.snapshot)
  const case1 = ctx.snapshot.cases.items.find(story => story.code === 'case-001')!
  const case2 = ctx.snapshot.cases.items.find(story => story.code === 'case-002')!
  const case3 = ctx.snapshot.cases.items.find(story => story.code === 'case-003')!
  expect(relatedCasesForStory(ctx.snapshot, case1).map(story => story.code)).toEqual(['case-002'])
  expect(relatedCasesForStory(ctx.snapshot, case2).map(story => story.code)).toEqual(['case-001'])
  expect(relatedCasesForStory(ctx.snapshot, case3)).toEqual([])

  const productGroups = productStoryGroups('mining-trucks', [case1])
  expect(productGroups.map(group => group.kind)).toEqual(['solution', 'case'])
  expect(productGroups[0]!.items.map(story => story.code)).toEqual(['roads', 'construction', 'ports'])
  expect(productGroups[1]!.items.map(story => story.code)).toEqual(['case-001'])

  expect(solutionRelatedSolutions('mining').map(story => story.code)).toEqual(['roads', 'construction', 'ports', 'parts', 'manufacturing', 'warehousing'])
  expect(solutionRelatedSolutions('unknown')).toEqual([])
  const caseGroups = caseStoryGroups([solutionRelatedSolutions('mining')[0]!], [case1])
  expect(caseGroups.map(group => group.kind)).toEqual(['solution', 'case'])
  const relatedGroups = solutionStoryGroups(solutionRelatedSolutions('mining'), [case1])
  expect(relatedGroups[0]!.mosaic).toBe('related')
  expect(relatedGroups[0]!.items).toHaveLength(6)
  expect(relatedGroups[1]!.items.map(story => story.code)).toEqual(['case-001'])
  expect(summaries).toHaveLength(3)
})

it('builds serializable views for case and solution routes', async () => {
  const ctx = await fixtureContext()
  const caseIndex = caseIndexRouteView(ctx, 'zh')
  expect(caseIndex.view.mode).toBe('case-index')
  expect(caseIndex.view.caseItems?.map(story => story.code)).toEqual(['case-001', 'case-002', 'case-003'])
  expect(caseIndex.view.total).toBe(3)
  expect(caseIndex.view.filters?.type).toEqual(['delivery', 'application', 'parts'])
  expect(caseIndex.props.title).toBe('客户案例')

  const caseDetail = caseDetailRouteView(ctx, 'en', 'mining-fleet')!
  expect(caseDetail.view.mode).toBe('case-detail')
  expect(caseDetail.view.story?.data.slug).toBe('mining-fleet')
  expect(caseDetail.view.relatedSolutions?.map(story => story.code)).toEqual(['mining'])
  expect(caseDetail.view.relatedCases?.map(story => story.code)).toEqual(['case-002'])
  expect(caseDetail.props.seo.jsonLd?.length).toBe(1)
  expect(JSON.stringify(caseDetail.props.seo.jsonLd)).toContain('VideoObject')
  expect(caseDetailRouteView(ctx, 'en', 'missing')).toBeUndefined()

  const solutionsIndex = solutionsIndexRouteView(ctx, 'ru')
  expect(solutionsIndex.view.solutionItems).toHaveLength(8)
  expect(solutionsIndex.view.title).toBe('Решения')

  const solutionDetail = solutionDetailRouteView(ctx, 'en', 'mining')!
  expect(solutionDetail.view.mode).toBe('solution-detail')
  expect(solutionDetail.view.guide?.groups.map(group => group.label)).toEqual(['Drilling', 'Haulage'])
  expect(solutionDetail.view.relatedSolutions).toHaveLength(6)
  expect(solutionDetail.view.relatedCases?.map(story => story.code)).toEqual(['case-001'])
  expect(solutionDetailRouteView(ctx, 'en', 'missing')).toBeUndefined()
})
