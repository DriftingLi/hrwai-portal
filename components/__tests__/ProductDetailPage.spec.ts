// @vitest-environment nuxt
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { expect, it } from 'vitest'
import ProductDetailPage from '~/components/ProductDetailPage.vue'
import { languageSwitchPath } from '~/utils/portalLocale'
import { portalPhones, portalWhatsApp } from '~/config/portalContacts'

it.each([
  ['/product/demo', ['/shared.jpg'], '返回'],
  ['/en/product/demo', ['/en-2.jpg', '/en-1.jpg'], 'Back'],
  ['/ru/product/demo', ['/shared.jpg'], 'Назад']
] as const)('shows published gallery, localized details and zoomable images at %s', async (route, expected, backLabel) => {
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
      expect(page.find('.trail').exists()).toBe(false)
      expect(page.get('.back').text()).toContain(backLabel)
      expect(page.findAll('.details img').map(image => image.attributes('src'))).toEqual(expected)
      expect(languageSwitchPath('ru', route, '')).toBe('/ru/product/demo')
      await page.get('.thumbs button:last-child').trigger('click')
      expect(page.get('.hero-photo img').attributes('src')).toBe('/side.jpg')
      await page.get('.hero-photo').trigger('click')
      const viewer = page.get<HTMLDialogElement>('dialog.product-viewer')
      expect(viewer.element.open).toBe(true)
      expect(viewer.get('.viewer-image').attributes('src')).toBe('/side.jpg')
      await viewer.get('.viewer-zoom-in').trigger('click')
      expect(viewer.get('.viewer-image').attributes('style')).toContain('scale(1.25)')
      await viewer.get('.viewer-reset').trigger('click')
      expect(viewer.get('.viewer-image').attributes('style')).toContain('scale(1)')
      await viewer.get('.viewer-close').trigger('click')
      expect(viewer.element.open).toBe(false)
      await page.get('.details .detail-photo').trigger('click')
      expect(viewer.element.open).toBe(true)
      expect(viewer.get('.viewer-image').attributes('src')).toBe(expected[0])
      await viewer.get('.viewer-close').trigger('click')
      await page.get('.hero-photo').trigger('touchstart', { touches: [{ clientX: 50, clientY: 100 }] })
      await page.get('.hero-photo').trigger('touchend', { changedTouches: [{ clientX: 160, clientY: 102 }] })
      expect(page.get('.hero-photo img').attributes('src')).toBe('/front.jpg')
      await page.get('.hero-photo img').trigger('error')
      expect(page.get('.hero-photo img').attributes('src')).toBe('/side.jpg')
      await page.get('.bottom-contact button').trigger('click')
      const inquiry = page.get<HTMLDialogElement>('dialog.inquiry-dialog')
      expect(inquiry.element.open).toBe(true)
      expect(inquiry.find('.product-photo').exists()).toBe(false)
      expect(inquiry.find('.photo-picker').exists()).toBe(false)
      expect(inquiry.get('.inquiry-channels').findAll('a[href^="tel:"]').map(link => link.attributes('href')))
        .toEqual(portalPhones.map(phone => phone.href))
      expect(inquiry.get('.inquiry-channels').get('img').attributes('src')).toBe(portalWhatsApp.qr)
    } finally {
      page.unmount()
    }
  } finally {
    unregister()
    config.public.productCatalog = previous
  }
})

it('renders legacy products without breadcrumb, empty detail block or footer hooks', async () => {
  const page = await mountSuspended(ProductDetailPage, { route: '/product/nte240' })
  try {
    expect(page.text()).toContain('NTE240')
    expect(page.find('.trail').exists()).toBe(false)
    expect(page.get('.back').text()).toContain('返回')
    expect(page.find('.details').exists()).toBe(false)
    expect(page.find('.thumbs').exists()).toBe(false)
  } finally {
    page.unmount()
  }
})
