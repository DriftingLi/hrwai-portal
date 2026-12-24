// @vitest-environment node
import { expect, it, vi } from 'vitest'
import { productCatalogEntry, productCategory } from '../../../catalog/taxonomy'
import { buildProductCatalogScope } from '../../../snapshot/derive'
import type { PortalProduct } from '../../../catalog/types'
import { buildCatalogScope, fetchProductsIndex, parseProductsIndex } from '../catalog-index'
import { resolveCatalogQuery } from '../catalog-query'
import {
  buildCategorySearchIndex, matchCategories, matchProductModels, normalizeSearchText, tokenizeSearch
} from '../catalog-search'
import { fixtureContext } from './test-context'

it('resolves legacy catalog queries to the same primary/branch as productCatalogEntry', () => {
  const cases = [
    { variant: 'group' as const, scope: 'parts-tools', filter: 'mall-c93' },
    { variant: 'index' as const, scope: '', filter: 'excavators' },
    { variant: 'index' as const, scope: '', filter: 'mall-c253' },
    { variant: 'category' as const, scope: 'excavators', filter: 'mall-c253' },
    { variant: 'category' as const, scope: 'excavators', filter: 'loaders' },
    { variant: 'group' as const, scope: 'parts-tools', filter: 'attachments-accessories' },
    { variant: 'index' as const, scope: '', filter: 'unknown-category' },
    { variant: 'index' as const, scope: '', filter: null },
  ]
  for (const item of cases) {
    const resolved = resolveCatalogQuery(item.variant, item.scope, item.filter)
    const legacy = productCatalogEntry({
      group: item.variant === 'group' ? item.scope : '',
      category: item.variant === 'category' ? item.scope : '',
      filter: item.filter ?? ''
    })
    expect(resolved.primaryKey, JSON.stringify(item)).toBe(legacy.primary.key)
    expect(resolved.branch, JSON.stringify(item)).toBe(legacy.branch)
  }
  expect(resolveCatalogQuery('group', 'parts-tools', 'mall-c93')).toEqual({ primaryKey: 'forklift-parts', branch: 'mall-c93' })
  expect(resolveCatalogQuery('group', 'parts-tools', 'attachments-accessories')).toEqual({ primaryKey: 'attachments-accessories', branch: '' })
  expect(resolveCatalogQuery('node', 'excavators', 'mall-c253')).toEqual({ primaryKey: '', branch: '' })
})

it('normalizes full-width search terms and matches categories/models from the static index shape', async () => {
  const ctx = await fixtureContext()
  expect(normalizeSearchText('  ＳＹ７５Ｃ  ').trim()).toBe('sy75c')
  expect(tokenizeSearch('  ｓｙ７５ｃ  ')).toEqual(['sy75c'])
  const zh = buildCategorySearchIndex('zh')
  const terms = tokenizeSearch('刹车片')
  const categories = matchCategories(zh, terms, 'zh')
  expect(categories.map(entry => entry.category.key)).toEqual(['mall-c93'])
  expect(categories[0]!.breadcrumb).toBe('叉车配件 / 制动系统')
  const models = matchProductModels(ctx.snapshot.products as unknown as PortalProduct[], tokenizeSearch('  ｓｙ７５ｃ  '), zh, 'zh')
  expect(models.map(item => item.id)).toEqual(['sy75c'])
  expect(matchProductModels(ctx.snapshot.products as unknown as PortalProduct[], tokenizeSearch('not-a-real-product'), zh, 'zh')).toEqual([])
  expect(matchProductModels(ctx.snapshot.products as unknown as PortalProduct[], tokenizeSearch('SY75C'), zh, 'zh').map(item => item.id)).toEqual(['sy75c'])
  const en = buildCategorySearchIndex('en')
  expect(matchCategories(en, tokenizeSearch('Braking'), 'en').map(entry => entry.category.key)).toEqual(['mall-c60'])
  expect(matchCategories(en, tokenizeSearch('刹车片'), 'en')).toEqual([])
  expect(productCategory('mall-c253')?.name).toBe('燃油小挖')
})

it('derives the same catalog scope from the products index as the build-time snapshot', async () => {
  const ctx = await fixtureContext()
  const products = ctx.snapshot.products as unknown as PortalProduct[]
  for (const key of ['excavators', 'mining', 'large-forklifts', 'mall-c253', 'forklift-parts']) {
    expect(buildCatalogScope(products, key), key).toEqual(buildProductCatalogScope(products, key))
  }
  expect(() => parseProductsIndex(null)).toThrow()
  expect(() => parseProductsIndex({ products: 'nope' })).toThrow()
  const fetchImpl = vi.fn(async () => new Response(JSON.stringify({ products: products, counts: {}, covers: {} }), { status: 200 }))
  const payload = await fetchProductsIndex('/indexes/products.json', fetchImpl as unknown as typeof fetch)
  expect(payload.products).toHaveLength(products.length)
  expect(fetchImpl).toHaveBeenCalledWith('/indexes/products.json', { headers: { Accept: 'application/json' } })
  const failing = vi.fn(async () => new Response('no', { status: 503 }))
  await expect(fetchProductsIndex('/indexes/products.json', failing as unknown as typeof fetch)).rejects.toThrow('503')
})
