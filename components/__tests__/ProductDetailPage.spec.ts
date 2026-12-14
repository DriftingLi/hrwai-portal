// @vitest-environment nuxt
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { expect, it } from 'vitest'
import ProductDetailPage from '~/components/ProductDetailPage.vue'
import { languageSwitchPath } from '~/utils/portalLocale'

it.each([
  ['/product/demo', ['/shared.jpg']],
  ['/en/product/demo', ['/en-2.jpg', '/en-1.jpg']],
  ['/ru/product/demo', ['/shared.jpg']]
] as const)('shows published gallery and localized details at %s', async (route, expected) => {
  const config = useRuntimeConfig()
  const previous = config.public.productCatalog
  config.public.productCatalog = true
  const unregister = registerEndpoint('/api/portal/products/demo', () => ({
    data: {
      id: 'demo', category: 'drill-rigs', name: { zh: '钻机', en: 'Rig', ru: 'Станок' },
      image: '/front.jpg', images: ['/front.jpg', '/side.jpg'],
      detail_images: { en: ['/en-2.jpg', '/en-1.jpg'], common: ['/shared.jpg'], ru: [] }
    }
  }))
  try {
    const page = await mountSuspended(ProductDetailPage, { route })
    try {
      expect(page.findAll('.details img').map(image => image.attributes('src'))).toEqual(expected)
      expect(languageSwitchPath('ru', route, '')).toBe('/ru/product/demo')
      await page.get('.thumbs button:last-child').trigger('click')
      expect(page.get('.hero-photo img').attributes('src')).toBe('/side.jpg')
      await page.get('.hero-photo').trigger('click')
      expect(page.get('dialog').element.open).toBe(true)
      page.get('dialog').element.close()
      await page.get('.hero-photo').trigger('touchstart', { touches: [{ clientX: 50, clientY: 100 }] })
      await page.get('.hero-photo').trigger('touchend', { changedTouches: [{ clientX: 160, clientY: 102 }] })
      expect(page.get('.hero-photo img').attributes('src')).toBe('/front.jpg')
      await page.get('.hero-photo img').trigger('error')
      expect(page.get('.hero-photo img').attributes('src')).toBe('/side.jpg')
      await page.get('.bottom-contact button').trigger('click')
      expect(page.get<HTMLDialogElement>('dialog.inquiry-dialog').element.open).toBe(true)
    } finally {
      page.unmount()
    }
  } finally {
    unregister()
    config.public.productCatalog = previous
  }
})

it('renders legacy products without an empty detail block', async () => {
  const page = await mountSuspended(ProductDetailPage, { route: '/product/nte240' })
  expect(page.text()).toContain('NTE240')
  expect(page.find('.details').exists()).toBe(false)
  expect(page.find('.thumbs').exists()).toBe(false)
  page.unmount()
})
