// @vitest-environment nuxt
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { getQuery } from 'h3'
import { expect, it } from 'vitest'
import { useRuntimeConfig } from '#imports'
import EquipmentCategoryPage from '~/components/EquipmentCategoryPage.vue'
import { portalEmail, portalPhones, portalWhatsApp } from '~/config/portalContacts'
import { languageSwitchPath } from '~/utils/portalLocale'
import { productScopeCount } from '~/config/productTaxonomy'

it('shows the shared product contacts and opens the follow-up form', async () => {
  const page = await mountSuspended(EquipmentCategoryPage, { route: '/products/excavators' })
  try {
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
  const unregister = registerEndpoint('/api/portal/products', event => {
    expect(getQuery(event).category).toBe('large-forklifts')
    return { data: available ? [{
      id: 'test-live-forklift', category: 'large-forklifts', name: { zh: '已上架测试叉车' },
      model: 'FL-LIVE', description: '官网发布的简介', image: '/api/portal/product-images/test-live-image'
    }] : [] }
  })
  try {
    const page = await mountSuspended(EquipmentCategoryPage, { route: '/products/large-forklifts' })
    try {
      expect(page.get('.model-card').text()).toContain('已上架测试叉车')
      expect(page.get('.model-card img').attributes('src')).toBe('/api/portal/product-images/test-live-image')
    } finally {
      page.unmount()
    }
    available = false
    const offline = await mountSuspended(EquipmentCategoryPage, { route: '/products/large-forklifts' })
    try {
      expect(offline.get('.equipment-empty').text()).toContain('暂无产品')
      expect(offline.find('.model-card').exists()).toBe(false)
    } finally {
      offline.unmount()
    }
  } finally {
    unregister()
    config.public.productCatalog = previous
  }
})

it('browses the group, shares a deep filter, and keeps it when switching language', async () => {
  const route = '/products/group/parts-tools'
  const page = await mountSuspended(EquipmentCategoryPage, { route })
  try {
    expect(page.get('.filter-options').text()).toContain('叉车配件')
    expect(page.get('.filter-options').text()).not.toContain('刹车片')
    expect(page.get('a[href="/products/group/parts-tools?category=mall-c93"]').text()).toBe('刹车片')
    expect(languageSwitchPath('ru', route, '', 'mall-c93')).toBe('/ru' + route + '?category=mall-c93')
  } finally {
    page.unmount()
  }
  const filtered = await mountSuspended(EquipmentCategoryPage, { route: route + '?category=mall-c93' })
  try {
    expect(filtered.get('.filter-trail').text()).toContain('制动系统')
    expect(filtered.get('.filter-trail [aria-current="true"]').text()).toBe('刹车片')
    expect(filtered.findAll('.filter-trail [aria-current="true"]')).toHaveLength(1)
    expect(filtered.get('.equipment-empty').text()).toContain('暂无产品')
  } finally {
    filtered.unmount()
  }
  expect(productScopeCount('parts-tools', { 'forklift-parts': 1, 'mall-c93': 2, excavators: 6 })).toBe(3)
})
