// @vitest-environment nuxt
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { getQuery } from 'h3'
import { expect, it, vi } from 'vitest'
import { useRuntimeConfig } from '#imports'
import ProductCatalogPage from '~/components/ProductCatalogPage.vue'
import ProductCatalogModels from '~/components/ProductCatalogModels.vue'
import ProductSubcategoryPage from '~/components/ProductSubcategoryPage.vue'
import SectionEquipment from '~/components/home/SectionEquipment.vue'
import { portalEmail, portalPhones, portalWhatsApp } from '~/config/portalContacts'
import { languageSwitchPath } from '~/utils/portalLocale'
import { productCatalogCategories, productCatalogEntry, productScopeCount } from '~/config/productTaxonomy'

it('displays localized model and description with independent Chinese fallback', async () => {
  const page = await mountSuspended(ProductCatalogModels, { props: {
    locale: 'en',
    models: [{
      id: 'localized', category: 'loaders', image: '/images/equipment/sw955k-s.webp',
      name: { zh: '装载机', en: 'Wheel loader', ru: 'Погрузчик' },
      model: '中文型号', description: '中文简介', model_i18n: { en: 'Model EN' },
      description_i18n: { en: '', ru: 'Описание' }
    }]
  } })
  try {
    const fields = () => page.findAll('.model-card .model-meta').map(field => field.text())
    expect(fields()).toEqual(['Model EN', '中文简介'])
    await page.setProps({ locale: 'ru' })
    expect(fields()).toEqual(['中文型号', 'Описание'])
  } finally {
    page.unmount()
  }
})

it('shows product cards for a category without subcategories and opens the inquiry dialog', async () => {
  const page = await mountSuspended(ProductCatalogPage, { route: '/products/bulldozers' })
  try {
    expect(page.findAll('.catalog-section h2').map(heading => heading.text())).toEqual(['推土机'])
    expect(page.findAll('.catalog-card')).toHaveLength(0)
    expect(page.get('.catalog-section').find('.model-card').exists()).toBe(true)
    await page.get('.model-card .inquiry-button').trigger('click')
    const product = page.get('dialog')
    const photo = product.get('.product-photo')
    expect(photo.get('img').attributes('src')).toBe(page.get('.model-image img').attributes('src'))
    await photo.trigger('click')
    expect(photo.attributes('aria-pressed')).toBe('true')
    await photo.trigger('click')
    expect(photo.attributes('aria-pressed')).toBe('false')
    expect(product.element.open).toBe(true)
    await photo.trigger('click')
    await product.trigger('cancel')
    expect(product.element.open).toBe(true)
    expect(photo.attributes('aria-pressed')).toBe('false')
    const channels = product.get('.inquiry-channels')
    expect(channels.findAll('a[href^="tel:"]').map(link => link.attributes('href'))).toEqual(
      portalPhones.map(phone => phone.href)
    )
    expect(channels.get('a[href^="mailto:"]').attributes('href')).toBe('mailto:' + portalEmail)
    expect(channels.get(`a[href="${portalWhatsApp.href}"]`).text()).toBe(portalWhatsApp.displayNumber)
    expect(channels.get('img').attributes('src')).toBe(portalWhatsApp.qr)

    await product.get('button[aria-haspopup="dialog"]').trigger('click')
    const followUp = product.get('dialog')
    expect(followUp.element.open).toBe(true)
    expect(followUp.get('input[name="contact"]').attributes('type')).toBe('text')
    await followUp.get('button[aria-label="关闭"]').trigger('click')
    expect(followUp.element.open).toBe(false)
    expect(product.element.open).toBe(true)
  } finally {
    page.unmount()
  }
})

it('lists subcategory cards instead of products on a category with children', async () => {
  const page = await mountSuspended(ProductCatalogPage, { route: '/products/excavators' })
  try {
    const cards = page.findAll('.catalog-card')
    expect(cards.map(card => card.attributes('href'))).toEqual([
      '/products/excavators/mall-c256', '/products/excavators/mall-c257', '/products/excavators/mall-c258',
      '/products/excavators/mall-c259', '/products/excavators/mall-c260', '/products/excavators/mall-c261',
      '/products/excavators/mall-c251', '/products/excavators/mall-c252', '/products/excavators/mall-c253',
      '/products/excavators/mall-c254', '/products/excavators/mall-c255'
    ])
    expect(cards.map(card => card.find('.catalog-card-count strong').text())).toEqual(['0', '1', '2', '0', '0', '0', '0', '0', '1', '0', '2'])
    expect(page.find('.model-card').exists()).toBe(false)
    expect(page.get('.catalog-sidebar a[aria-current="page"]').text()).toBe('挖掘机')
  } finally {
    page.unmount()
  }
})

it('shows product cards on the deeper subcategory page with a breadcrumb', async () => {
  const page = await mountSuspended(ProductSubcategoryPage, { route: '/products/excavators/mall-c253' })
  try {
    expect(page.get('h1').text()).toBe('燃油小挖')
    expect(page.findAll('.catalog-breadcrumb a').map(link => link.text())).toEqual(['产品', '挖掘机'])
    expect(page.get('.catalog-breadcrumb [aria-current="page"]').text()).toBe('燃油小挖')
    expect(page.findAll('.model-card')).toHaveLength(1)
    expect(page.get('.model-card h3').text()).toBe('小型液压挖掘机')
    expect(page.get('.catalog-sidebar a[aria-current="page"]').text()).toBe('挖掘机')
  } finally {
    page.unmount()
  }
})

it('titles the child section with the concrete category name instead of a generic label', async () => {
  const cases = [
    ['/products/forklift-parts/mall-c60', '制动系统', '制动系统'],
    ['/en/products/forklift-parts/mall-c60', 'Braking Systems', 'Braking Systems'],
    ['/ru/products/forklift-parts/mall-c60', 'Тормозные системы', 'Тормозные системы']
  ] as const
  for (const [route, section, breadcrumbLeaf] of cases) {
    const page = await mountSuspended(ProductSubcategoryPage, { route })
    try {
      // The child section lists the current node's children, so its title is the
      // concrete category name — not the generic "细分类" / "Subcategories".
      expect(page.get('.catalog-section h2').text()).toBe(section)
      expect(page.get('.catalog-breadcrumb [aria-current="page"]').text()).toBe(breadcrumbLeaf)
      expect(page.text()).not.toContain('细分类')
      expect(page.text()).not.toContain('Subcategories')
    } finally {
      page.unmount()
    }
  }
})

it('rejects subcategory paths that are not below the primary category', async () => {
  await expect(mountSuspended(ProductSubcategoryPage, { route: '/products/excavators/mall-c93' })).rejects.toThrow()
  await expect(mountSuspended(ProductSubcategoryPage, { route: '/products/excavators/excavators' })).rejects.toThrow()
})

it('uses only the live response after the FL catalog is enabled', async () => {
  const config = useRuntimeConfig()
  const previous = config.public.productCatalog
  config.public.productCatalog = true
  let available = true
  const requests: unknown[] = []
  const unregister = registerEndpoint('/api/portal/products', event => {
    const { category } = getQuery(event)
    expect([undefined, 'large-forklifts']).toContain(category)
    requests.push(category)
    return { data: available ? [{
      id: 'test-live-forklift', category: 'large-forklifts', name: { zh: '已上架测试叉车' },
      model: 'FL-LIVE', description: '官网发布的简介', image: '/api/portal/product-images/test-live-image',
      images: ['/api/portal/product-images/test-live-image', '/side.png', '/back.png']
    }] : [] }
  })
  try {
    const page = await mountSuspended(ProductCatalogPage, { route: '/products/large-forklifts' })
    try {
      await vi.waitFor(() => expect(page.get('.model-card').text()).toContain('已上架测试叉车'))
      expect(page.get('.model-card img').attributes('src')).toBe('/api/portal/product-images/test-live-image')
      const buttons = page.findAll('.model-card .photo-picker button')
      expect(buttons).toHaveLength(3)
      await buttons[2]!.trigger('click')
      expect(page.get('.model-card img').attributes('src')).toBe('/back.png')
      await page.get('.model-card .card-zoom').trigger('click')
      expect(page.get('.product-photo.enlarged img').attributes('src')).toBe('/back.png')
      expect(page.findAll('.preview-actions .photo-picker button')).toHaveLength(3)
      await page.get('.product-photo').trigger('click')
      expect(page.get('dialog').element.open).toBe(false)
      await vi.waitFor(() => expect(page.find('.product-photo').exists()).toBe(false))
      expect(page.get('.model-card img').attributes('src')).toBe('/back.png')
      await page.get('.model-card .card-zoom').trigger('click')
      await page.get('.preview-actions .portal-btn').trigger('click')
      expect(page.get('.product-photo img').attributes('src')).toBe('/back.png')
      await page.get('.inquiry-details .photo-picker button').trigger('click')
      expect(page.get('.product-photo img').attributes('src')).toBe('/api/portal/product-images/test-live-image')
      await page.get('.dialog-close').trigger('click')
      const search = page.get('input[type="search"]')
      await search.setValue('fl-live')
      await vi.waitFor(() => expect(page.get('[aria-label="搜索结果"] .model-card').text()).toContain('已上架测试叉车'))
      await search.setValue('SY75C')
      expect(page.get('[aria-label="搜索结果"]').text()).toContain('没有找到')
      expect(requests.filter(category => category === undefined)).toHaveLength(1)
    } finally {
      page.unmount()
    }
    available = false
    const offline = await mountSuspended(ProductCatalogPage, { route: '/products/large-forklifts' })
    try {
      await vi.waitFor(() => expect(offline.findAll('.catalog-branch > .catalog-card').map(link => link.attributes('href'))).toEqual([
        '/products/large-forklifts/mall-c10', '/products/large-forklifts/mall-c9'
      ]))
      expect(offline.findAll('.catalog-branch-children').map(group => group.findAll('a').map(link => link.attributes('href')))).toEqual([
        ['/products/large-forklifts/mall-c17', '/products/large-forklifts/mall-c19'],
        ['/products/large-forklifts/mall-c14']
      ])
      expect(offline.find('.model-card').exists()).toBe(false)
    } finally {
      offline.unmount()
    }
  } finally {
    unregister()
    config.public.productCatalog = previous
  }
})

it('searches all categories and links a matching subcategory to its own page', async () => {
  const page = await mountSuspended(ProductCatalogPage, { route: '/products' })
  try {
    const search = page.get<HTMLInputElement>('input[type="search"]')
    const results = () => page.get('[aria-label="搜索结果"]')
    await search.setValue('  ｓｙ７５ｃ  ')
    await vi.waitFor(() => expect(results().get('.model-card').text()).toContain('SY75C'))
    expect(results().findAll('.model-card')).toHaveLength(1)
    await search.setValue('刹车片')
    const category = results().get('.category-results a')
    expect(category.text()).toContain('叉车配件 / 制动系统')
    expect(category.attributes('href')).toBe('/products/forklift-parts/mall-c93')
  } finally {
    page.unmount()
  }
})

it('uses the first available live photo across descendants and falls back on load errors', async () => {
  const config = useRuntimeConfig()
  const previous = config.public.productCatalog
  config.public.productCatalog = true
  const unregister = registerEndpoint('/api/portal/products', () => ({ data: [
    { category: 'mall-c10', image: ' ' },
    { category: 'mall-c10', image: '', images: ['/forklift.webp'] },
    { category: 'large-forklifts', image: '/later.webp' },
    { category: 'excavators', image: '/live.webp' }
  ] }))
  const unregisterCounts = registerEndpoint('/api/portal/product-counts', () => ({ data: { 'mall-c10': 2 } }))
  try {
    const home = await mountSuspended(SectionEquipment, { route: '/zh' })
    const forklift = home.get('a[href="/products/large-forklifts"]')
    expect(forklift.get('img').attributes('src')).toBe('/forklift.webp')
    await forklift.get('img').trigger('error')
    expect(forklift.find('svg').exists()).toBe(true)
    const excavators = home.get('a[href="/products/excavators"]')
    expect(excavators.get('img').attributes('src')).toBe('/live.webp')
    await excavators.get('img').trigger('error')
    expect(excavators.get('img').attributes('src')).toContain('/images/equipment/')
    home.unmount()
  } finally {
    unregister()
    unregisterCounts()
    config.public.productCatalog = previous
  }
})

it('keeps local covers and independent counts when the live product list is unavailable', async () => {
  const config = useRuntimeConfig()
  const previous = config.public.productCatalog
  config.public.productCatalog = true
  const unregister = registerEndpoint('/api/portal/products', () => { throw new Error('offline') })
  const unregisterCounts = registerEndpoint('/api/portal/product-counts', () => ({ data: { 'mall-c10': 9 } }))
  try {
    const home = await mountSuspended(SectionEquipment, { route: '/zh' })
    expect(home.get('a[href="/products/excavators"] img').attributes('src')).toContain('/images/equipment/')
    const forklift = home.get('a[href="/products/large-forklifts"]')
    expect(forklift.get('.category-count').text()).toContain('9')
    expect(forklift.find('svg').exists()).toBe(true)
    home.unmount()
  } finally {
    unregister()
    unregisterCounts()
    config.public.productCatalog = previous
  }
})

it('opens all homepage categories in the catalog', async () => {
  const home = await mountSuspended(SectionEquipment, { route: '/zh' })
  try {
    expect(home.get('.category-card').attributes('href')).toBe('/products/mining')
    expect(home.get('.category-card img').attributes('src')).toContain('zgyx-420ta-1')
    expect(home.findAll('.category-card').map(card => card.attributes('href')).sort()).toEqual(
      productCatalogCategories.map(({ key }) => '/products/' + key).sort()
    )
  } finally {
    home.unmount()
  }
})

it('keeps existing deep links working by resolving them to the deeper page', () => {
  const route = '/products/group/parts-tools'
  expect(productCatalogEntry({ group: 'parts-tools', category: '', filter: 'mall-c93' })).toMatchObject({
    primary: { key: 'forklift-parts' }, branch: 'mall-c93'
  })
  expect(productCatalogEntry({ group: '', category: '', filter: 'excavators' })).toMatchObject({
    primary: { key: 'excavators' }, branch: ''
  })
  expect(languageSwitchPath('ru', route, '', 'mall-c93')).toBe('/ru' + route + '?category=mall-c93')
  expect(languageSwitchPath('zh', '/ru/products/forklift-parts/mall-c93', '')).toBe('/products/forklift-parts/mall-c93')
  expect(productScopeCount('parts-tools', { 'forklift-parts': 1, 'mall-c93': 2, excavators: 6 })).toBe(3)
})
