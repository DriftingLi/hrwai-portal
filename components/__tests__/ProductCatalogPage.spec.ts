// @vitest-environment nuxt
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { getQuery } from 'h3'
import { expect, it, vi } from 'vitest'
import { useRuntimeConfig } from '#imports'
import ProductCatalogPage from '~/components/ProductCatalogPage.vue'
import ProductCatalogModels from '~/components/ProductCatalogModels.vue'
import SectionEquipment from '~/components/home/SectionEquipment.vue'
import { portalEmail, portalPhones, portalWhatsApp } from '~/config/portalContacts'
import { languageSwitchPath } from '~/utils/portalLocale'
import { productCatalogCategories, productScopeCount } from '~/config/productTaxonomy'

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
    const fields = () => page.findAll('.model-row .model-meta').map(field => field.text())
    expect(fields()).toEqual(['Model EN', '中文简介'])
    await page.setProps({ locale: 'ru' })
    expect(fields()).toEqual(['中文型号', 'Описание'])
  } finally {
    page.unmount()
  }
})

it('shows the shared product contacts and opens the follow-up form', async () => {
  const page = await mountSuspended(ProductCatalogPage, { route: '/products?category=excavators' })
  try {
    expect(page.findAll('.catalog-section h2').map(heading => heading.text())).toEqual(['挖掘机'])
    expect(page.get('.catalog-section').find('.model-row').exists()).toBe(true)
    await page.findAll('button[aria-haspopup="dialog"]')[0]!.trigger('click')
    const product = page.get('dialog')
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
      model: 'FL-LIVE', description: '官网发布的简介', image: '/api/portal/product-images/test-live-image'
    }] : [] }
  })
  try {
    const page = await mountSuspended(ProductCatalogPage, { route: '/products?category=large-forklifts' })
    try {
      await vi.waitFor(() => expect(page.get('.model-row').text()).toContain('已上架测试叉车'))
      expect(page.get('.model-row img').attributes('src')).toBe('/api/portal/product-images/test-live-image')
      const search = page.get('input[type="search"]')
      await search.setValue('fl-live')
      await vi.waitFor(() => expect(page.get('[aria-label="搜索结果"] .model-row').text()).toContain('已上架测试叉车'))
      await search.setValue('SY75C')
      expect(page.get('[aria-label="搜索结果"]').text()).toContain('没有找到')
      expect(requests.filter(category => category === undefined)).toHaveLength(1)
    } finally {
      page.unmount()
    }
    available = false
    const offline = await mountSuspended(ProductCatalogPage, { route: '/products?category=large-forklifts' })
    try {
      await offline.get('.category-row').trigger('click')
      await vi.waitFor(() => expect(offline.get('.equipment-empty').text()).toContain('暂无产品'))
      expect(offline.find('.model-row').exists()).toBe(false)
    } finally {
      offline.unmount()
    }
  } finally {
    unregister()
    config.public.productCatalog = previous
  }
})

it('searches all categories by model and opens a matching subcategory in place', async () => {
  const page = await mountSuspended(ProductCatalogPage, { route: '/products' })
  try {
    const search = page.get<HTMLInputElement>('input[type="search"]')
    const results = () => page.get('[aria-label="搜索结果"]')
    await search.setValue('  ｓｙ７５ｃ  ')
    await vi.waitFor(() => expect(results().get('.model-row').text()).toContain('SY75C'))
    expect(results().findAll('.model-row')).toHaveLength(1)
    await search.setValue('刹车片')
    const category = results().get('.category-results button')
    expect(category.text()).toContain('叉车配件 / 制动系统')
    await category.trigger('click')
    expect(search.element.value).toBe('')
    expect(page.get('.catalog-sidebar [aria-current="true"]').text()).toBe('叉车配件')
    expect(page.get('.category-row[aria-expanded="true"]').text()).toBe('刹车片')
  } finally {
    page.unmount()
  }
})

it('opens all homepage categories in the new catalog', async () => {
  const home = await mountSuspended(SectionEquipment, { route: '/zh' })
  try {
    expect(home.findAll('.category-card').map(card => card.attributes('href'))).toEqual(
      productCatalogCategories.map(({ key }) => '/products?category=' + key)
    )
  } finally {
    home.unmount()
  }
})

it('expands child categories in place and accepts existing deep links', async () => {
  const route = '/products/group/parts-tools'
  const catalogRoute = '/products?category=large-forklifts'
  const page = await mountSuspended(ProductCatalogPage, { route: catalogRoute })
  try {
    const select = (label: string) => page.findAll('button').find(button => button.text() === label)!.trigger('click')
    await select('叉车配件')
    await select('刹车片')
    expect(page.get('button[aria-expanded="true"]').text()).toBe('刹车片')
    await vi.waitFor(() => expect(page.get('.equipment-empty').text()).toContain('暂无产品'))
    expect(page.findAll('.catalog-sections a')).toHaveLength(0)
    expect(languageSwitchPath('ru', route, '', 'mall-c93')).toBe('/ru' + route + '?category=mall-c93')
  } finally {
    page.unmount()
  }
  const filtered = await mountSuspended(ProductCatalogPage, { route: route + '?category=mall-c93' })
  try {
    expect(filtered.get('.catalog-sidebar [aria-current="true"]').text()).toBe('叉车配件')
    expect(filtered.get('button[aria-expanded="true"]').text()).toBe('刹车片')
    expect(filtered.get('.equipment-empty').text()).toContain('暂无产品')
  } finally {
    filtered.unmount()
  }
  expect(productScopeCount('parts-tools', { 'forklift-parts': 1, 'mall-c93': 2, excavators: 6 })).toBe(3)
})
