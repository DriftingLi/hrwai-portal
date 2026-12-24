import { describe, expect, it } from 'vitest'
import { parseBuildEnv } from '../../config/env'
import { loadFixtureSnapshot } from '../fixture'
import {
  buildProductCatalogScope,
  caseDetail,
  caseSummaries,
  casesForProduct,
  casesForSolution,
  featuredArchive,
  featuredCaseSummaries,
  featuredDetail,
  featuredList,
  featuredListHot,
  productCovers,
  productCounts,
  queryCases
} from '../derive'

const config = parseBuildEnv({
  PORTAL_SITE_URL: 'https://www.hrwai.cn',
  PORTAL_SNAPSHOT_MODE: 'fixture',
  PORTAL_MEDIA_BASE: 'https://cdn.example.com/assets'
})
const snapshot = loadFixtureSnapshot(config)

describe('featured derivation', () => {
  it('lists summaries by latest and hot order without leaking content payloads', () => {
    const latest = featuredList(snapshot, 'zh')
    expect(latest.map(item => item.content_id)).toEqual([101, 102, 103, 104, 105, 106])
    expect(latest[0]).not.toHaveProperty('content')
    expect(latest[0]).not.toHaveProperty('docx_url')
    expect(featuredListHot(snapshot, 'zh').map(item => item.content_id)).toEqual([102, 101, 104, 103, 106, 105])
    expect(featuredList(snapshot, 'en').map(item => item.content_id)).toEqual([201, 202])
  })

  it('pages and filters the archive deterministically', () => {
    const company = featuredArchive(snapshot, 'zh', { category: 'company', pageSize: 1, page: 2 })
    expect(company.items.map(item => item.content_id)).toEqual([106])
    expect(company).toMatchObject({ page: 2, pages: 2, total: 2 })
    const hot = featuredArchive(snapshot, 'zh', { sort: 'hot', pageSize: 2, page: 1 })
    expect(hot.items.map(item => item.content_id)).toEqual([102, 101])
    expect(hot).toMatchObject({ page: 1, pages: 3, total: 6 })
    const all = featuredArchive(snapshot, 'en', {})
    expect(all.items.map(item => item.content_id)).toEqual([201, 202])
  })

  it('derives article detail, related items, prev/next and rendered content from the same snapshot', () => {
    const detail = featuredDetail(snapshot, 101, config)!
    expect(detail.canonicalPath).toBe('/content/101')
    expect(detail.prev).toBeNull()
    expect(detail.next?.content_id).toBe(102)
    expect(detail.related.map(item => item.content_id)).toEqual([106])
    expect(detail.renderedContent).toContain('<h2 id="项目进展">项目进展</h2>')
    expect(detail.renderedContent).toContain('src="https://cdn.example.com/assets/static/uploads/featured/demo.webp"')
    expect(detail.toc.map(item => item.text)).toEqual(['项目进展', '下一步'])
    expect(detail.toc.every(item => item.depth === 2)).toBe(true)
    const second = featuredDetail(snapshot, 102, config)!
    expect(second.prev?.content_id).toBe(101)
    expect(second.next?.content_id).toBe(103)
    expect(second.related).toEqual([])
    const docx = featuredDetail(snapshot, 106, config)!
    expect(docx.renderedContent).toBe('')
    expect(docx.toc).toEqual([])
    expect(docx.docxUrl).toBe('https://cdn.example.com/assets/static/uploads/featured/sample.docx')
    expect(featuredDetail(snapshot, 201, config)!.canonicalPath).toBe('/en/content/201')
    expect(featuredDetail(snapshot, 999, config)).toBeUndefined()
  })
})

describe('catalog derivation', () => {
  it('derives exact category counts and primary covers from products', () => {
    expect(productCounts(snapshot.products)).toEqual({ 'mining-trucks': 1, 'mall-c253': 1, 'mall-c262': 1, 'drill-rigs': 1 })
    const covers = productCovers(snapshot.products)
    expect(covers.mining).toBe('/images/equipment/zgyx-420ta-1.webp')
    expect(covers['specialty-trucks']).toBe('/images/equipment/nte240.webp')
    expect(covers.excavators).toBe('/images/equipment/sy75c.webp')
    expect(covers.loaders).toBe('/images/equipment/sw955k-s.webp')
  })

  it('groups products by category subtree with thumbnails and counts', () => {
    const mining = buildProductCatalogScope(snapshot.products, 'mining')
    expect(mining.scope).toBe('mining')
    expect(Object.keys(mining.models)).toEqual(['drill-rigs'])
    expect(mining.models['drill-rigs']!.map(p => p.id)).toEqual(['zgyx-420ta-1'])
    expect(mining.counts).toEqual({ 'drill-rigs': 1 })
    expect(mining.thumbnails.mining).toBe('/images/equipment/zgyx-420ta-1.webp')
    expect(mining.thumbnails['drill-rigs']).toBe('/images/equipment/zgyx-420ta-1.webp')
    const construction = buildProductCatalogScope(snapshot.products, 'construction')
    expect(Object.keys(construction.models).sort()).toEqual(['mall-c253', 'mall-c262', 'mining-trucks'])
    expect(construction.counts).toEqual({ 'mall-c253': 1, 'mall-c262': 1, 'mining-trucks': 1 })
    expect(construction.thumbnails.construction).toBe('/images/equipment/nte240.webp')
    expect(buildProductCatalogScope(snapshot.products, 'specialty-trucks').models['mining-trucks']!.map(p => p.id)).toEqual(['nte240'])
    expect(buildProductCatalogScope(snapshot.products, 'excavators').models['mall-c253']!.map(p => p.id)).toEqual(['sy75c'])
  })
})

describe('case derivation', () => {
  it('summarises cases without blocks, in backend rank order', () => {
    const summaries = caseSummaries(snapshot)
    expect(summaries.map(item => item.data.slug)).toEqual(['mining-fleet', 'road-project', 'port-project'])
    expect(summaries[0]!.data.blocks).toEqual([])
    expect(summaries[0]!.data.languages.zh!.blocks).toEqual({})
    expect(snapshot.cases.items[0]!.data.blocks.length).toBeGreaterThan(0)
    expect(featuredCaseSummaries(snapshot).map(item => item.data.slug)).toEqual(['mining-fleet', 'port-project'])
    expect(casesForProduct(snapshot, 'nte240').map(item => item.data.slug)).toEqual(['mining-fleet'])
    expect(casesForSolution(snapshot, 'mining').map(item => item.data.slug)).toEqual(['mining-fleet'])
    expect(caseDetail(snapshot, 'road-project')!.data.languages.en!.title).toBe('Kenya Road Project')
    expect(caseDetail(snapshot, 'missing')).toBeUndefined()
  })

  it('queries the static cases index like the old public endpoint', () => {
    const summaries = caseSummaries(snapshot)
    expect(queryCases(summaries, { industry: 'ports' }).items.map(item => item.data.slug)).toEqual(['port-project'])
    expect(queryCases(summaries, { type: 'application' }).items.map(item => item.data.slug)).toEqual(['road-project'])
    expect(queryCases(summaries, { country: 'CL' }).items.map(item => item.data.slug)).toEqual(['mining-fleet'])
    expect(queryCases(summaries, { category: 'excavators' }).items.map(item => item.data.slug)).toEqual(['road-project'])
    expect(queryCases(summaries, { q: 'nte240' }).items.map(item => item.data.slug)).toEqual(['mining-fleet'])
    expect(queryCases(summaries, { q: 'Кении' }).items.map(item => item.data.slug)).toEqual(['road-project'])
    const page2 = queryCases(summaries, { page: 2, pageSize: 2 })
    expect(page2).toMatchObject({ page: 2, pages: 2, total: 3 })
    expect(page2.items.map(item => item.data.slug)).toEqual(['port-project'])
    expect(queryCases(summaries, {}).items).toHaveLength(3)
  })
})