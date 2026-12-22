// @vitest-environment nuxt
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { expect, it, vi } from 'vitest'
import ProductCatalogPage from '~/components/ProductCatalogPage.vue'
import ProductDetailPage from '~/components/ProductDetailPage.vue'

function schemas(type: string) {
  return [...document.head.querySelectorAll('script[type="application/ld+json"]')]
    .map(node => JSON.parse(node.textContent || '{}'))
    .filter(value => value['@type'] === type)
}

async function waitForSchema(type: string) {
  return vi.waitFor(() => {
    const value = schemas(type).at(-1)
    if (!value) throw new Error(type + ' JSON-LD not found')
    return value
  })
}

it('emits Product JSON-LD for a detail page', async () => {
  const config = useRuntimeConfig()
  const previous = config.public.productCatalog
  config.public.productCatalog = true
  const unregister = registerEndpoint('/api/portal/products/demo', () => ({
    data: {
      id: 'demo', category: 'drill-rigs', name: { zh: '钻机', en: 'Rig', ru: 'Станок' },
      model: 'X1', image: '/front.jpg', images: ['/front.jpg'],
      description: 'A drill rig',
      description_i18n: { zh: '钻机描述' }
    }
  }))
  try {
    const page = await mountSuspended(ProductDetailPage, { route: '/product/demo' })
    try {
      const product = await waitForSchema('Product')
      expect(product).toMatchObject({
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: '钻机',
        sku: 'demo',
        model: 'X1',
        description: '钻机描述',
        category: '钻机'
      })
      expect(product.image).toMatch(/\/front\.jpg$/)
      expect(product.url).toMatch(/\/product\/demo$/)
      expect(product).not.toHaveProperty('offers')

      const breadcrumb = await waitForSchema('BreadcrumbList')
      expect(breadcrumb.itemListElement.map((entry: { position: number, name: string }) => [entry.position, entry.name])).toEqual([
        [1, '工程车之家'], [2, '产品'], [3, '矿山设备'], [4, '钻机'], [5, '钻机 · X1']
      ])
      const items = breadcrumb.itemListElement.map((entry: { item: string }) => entry.item)
      expect(items.map((item: string) => new URL(item).pathname)).toEqual([
        '/zh',
        '/products',
        '/products/mining',
        '/products/mining/drill-rigs',
        '/product/demo'
      ])
      expect(new Set(items.map((item: string) => new URL(item).origin)).size).toBe(1)
    } finally {
      page.unmount()
    }
  } finally {
    unregister()
    config.public.productCatalog = previous
  }
})

it('emits BreadcrumbList JSON-LD for a category page', async () => {
  const page = await mountSuspended(ProductCatalogPage, { route: '/products/excavators' })
  try {
    const breadcrumb = await waitForSchema('BreadcrumbList')
    expect(breadcrumb.itemListElement.map((entry: { position: number, name: string }) => [entry.position, entry.name])).toEqual([
      [1, '工程车之家'], [2, '产品'], [3, '挖掘机']
    ])
    const items = breadcrumb.itemListElement.map((entry: { item: string }) => entry.item)
    expect(items.map((item: string) => new URL(item).pathname)).toEqual([
      '/zh',
      '/products',
      '/products/excavators'
    ])
    expect(new Set(items.map((item: string) => new URL(item).origin)).size).toBe(1)
  } finally {
    page.unmount()
  }
})
