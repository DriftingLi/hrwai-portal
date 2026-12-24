import { describe, expect, it } from 'vitest'
import rawFixture from '../fixtures/portal-snapshot.json'
import { parseBuildEnv } from '../../config/env'
import { SnapshotLoadError } from '../errors'
import { normalizeSnapshot } from '../normalize'
import { loadFixtureSnapshot } from '../fixture'

const fixtureConfig = parseBuildEnv({ PORTAL_SITE_URL: 'https://www.hrwai.cn', PORTAL_SNAPSHOT_MODE: 'fixture' })
const apiConfig = parseBuildEnv({
  PORTAL_SITE_URL: 'https://www.hrwai.cn',
  PORTAL_SNAPSHOT_MODE: 'api',
  PORTAL_API_BASE: 'https://api.example.com/',
  PORTAL_MEDIA_BASE: 'https://cdn.example.com/assets/'
})
const clone = () => structuredClone(rawFixture) as any

describe('fixture snapshot', () => {
  it('loads and validates the bundled fixture without touching the network', () => {
    const snapshot = loadFixtureSnapshot(fixtureConfig)
    expect(snapshot.version).toBe(1)
    expect(snapshot.source).toBe('fixture')
    expect(snapshot.products.map(p => p.id)).toEqual(['nte240', 'sy75c', 'sw955k-s', 'zgyx-420ta-1'])
    expect(snapshot.featured.zh).toHaveLength(6)
    expect(snapshot.featured.en).toHaveLength(2)
    expect(snapshot.featured.ru).toHaveLength(2)
    expect(snapshot.cases.items.map(c => c.data.slug)).toEqual(['mining-fleet', 'road-project', 'port-project'])
    expect(snapshot.cases.filters.kinds).toEqual(['case'])
    expect(snapshot.cases.industries.map(i => i.id)).toContain('mining')
    // fixture 使用站内 public 资源，构建时可原样作为相对地址输出。
    expect(snapshot.products[0]!.image).toBe('/images/equipment/nte240.webp')
  })

  it('rejects malformed, incomplete and duplicate snapshot data with actionable errors', () => {
    const badVersion = clone(); badVersion.version = 2
    expect(() => normalizeSnapshot(badVersion, fixtureConfig)).toThrow(SnapshotLoadError)
    expect(() => normalizeSnapshot(badVersion, fixtureConfig)).toThrow(/version/)

    const missingName = clone(); delete missingName.products[0].name.zh
    expect(() => normalizeSnapshot(missingName, fixtureConfig)).toThrow(/products\.0\.name\.zh/)

    const emptyProducts = clone(); emptyProducts.products = []
    expect(() => normalizeSnapshot(emptyProducts, fixtureConfig)).toThrow(/no published products/i)

    const emptyFeatured = clone(); emptyFeatured.featured.zh = []
    expect(() => normalizeSnapshot(emptyFeatured, fixtureConfig)).toThrow(/featured content.*zh/i)

    const emptyCases = clone(); emptyCases.cases.items = []
    expect(() => normalizeSnapshot(emptyCases, fixtureConfig)).toThrow(/no published cases/i)

    const duplicateId = clone(); duplicateId.featured.zh.push(structuredClone(duplicateId.featured.zh[0]))
    expect(() => normalizeSnapshot(duplicateId, fixtureConfig)).toThrow(/duplicate featured content_id 101/i)

    const badCategory = clone(); badCategory.products[0].category = 'not-a-category'
    expect(() => normalizeSnapshot(badCategory, fixtureConfig)).toThrow(/unknown product category/i)

    const docxWithoutUrl = clone(); docxWithoutUrl.featured.zh.find((a: any) => a.content_id === 106).docx_url = ''
    expect(() => normalizeSnapshot(docxWithoutUrl, fixtureConfig)).toThrow(/docx_url/)
  })

  it('accepts null collections returned by Go zero-value slices/maps in stored showcase content', () => {
    const raw = clone()
    raw.cases.items[0].data.gallery = null
    raw.cases.items[0].data.categories = null
    raw.cases.items[0].data.industries = null
    raw.cases.items[0].data.related = null
    raw.cases.items[0].data.products = null
    raw.cases.items[0].data.languages.en.overrides = null
    raw.cases.items[0].data.languages.en.blocks = null
    raw.cases.items[0].models[0].description_i18n = null
    const snapshot = normalizeSnapshot(raw, fixtureConfig)
    const story = snapshot.cases.items[0]!
    expect(story.data.gallery).toEqual([])
    expect(story.data.products).toEqual([])
    expect(story.data.languages.en!.overrides).toEqual({})
    expect(story.data.languages.en!.blocks).toEqual({})
    expect(story.models[0]!.description_i18n).toBeUndefined()
  })
  it('resolves backend media URLs against the public API and media bases', () => {
    const raw = clone()
    raw.products[0].image = '/api/portal/product-images/hero-uuid'
    raw.products[0].images = ['/api/portal/product-images/hero-uuid', '/static/uploads/product/side.webp']
    raw.products[0].detail_images = { common: ['/api/portal/product-images/detail-uuid'], en: ['/static/uploads/product/detail.webp'] }
    raw.featured.zh[0].cover_image = '/static/uploads/featured/cover.webp'
    raw.featured.zh.find((a: any) => a.content_id === 106).docx_url = '/static/uploads/featured/sample.docx'
    const snapshot = normalizeSnapshot(raw, apiConfig)
    const product = snapshot.products[0]!
    expect(product.image).toBe('https://api.example.com/api/portal/product-images/hero-uuid')
    expect(product.images).toEqual([
      'https://api.example.com/api/portal/product-images/hero-uuid',
      'https://cdn.example.com/assets/static/uploads/product/side.webp'
    ])
    expect(product.detail_images?.common).toEqual(['https://api.example.com/api/portal/product-images/detail-uuid'])
    expect(product.detail_images?.en).toEqual(['https://cdn.example.com/assets/static/uploads/product/detail.webp'])
    expect(snapshot.featured.zh[0]!.cover_image).toBe('https://cdn.example.com/assets/static/uploads/featured/cover.webp')
    expect(snapshot.featured.zh.find(a => a.content_id === 106)!.docx_url).toBe('https://cdn.example.com/assets/static/uploads/featured/sample.docx')
  })
})