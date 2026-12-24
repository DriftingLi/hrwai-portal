// @vitest-environment happy-dom
import { mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import ProductDetailPage from '../ProductDetailPage.vue'
import PortalInquiryForm from '../../inquiry/PortalInquiryForm.vue'
import { INQUIRY_OPEN_EVENT } from '../../inquiry/events'
import { productDetailRouteView } from '../views'
import { portalPhones, portalWhatsApp } from '../../inquiry/contacts'
import { fixtureContext } from './test-context'

function mountIsland(props: unknown): VueWrapper<any> {
  return mount(ProductDetailPage as any, { props: props as any, attachTo: document.body }) as any
}

afterEach(() => {
  vi.unstubAllGlobals()
})

it('shows published gallery, localized details, zoom, swipe and inquiry on the product detail island', async () => {
  const ctx = await fixtureContext()
  const result = productDetailRouteView(ctx, 'en', 'nte240')
  expect(result).toBeTruthy()
  const page = mountIsland(result!.view)
  try {
    expect(page.find('.trail').exists()).toBe(false)
    expect(page.get('.back').text()).toContain('Back')
    expect(page.get('.rich-description').text()).toContain('NTE240 electric drive mining truck')
    expect(page.findAll('.details img').map(image => image.attributes('src'))).toEqual(result!.view.detailImages)
    expect(result!.view.detailImages).toEqual(['/images/equipment/nte240.webp'])
    expect(page.get('.hero-photo img').attributes('src')).toBe('/images/equipment/nte240.webp')
    await page.get('.thumbs button:last-child').trigger('click')
    expect(page.get('.hero-photo img').attributes('src')).toBe('/images/hero-a-800.webp')
    await page.get('.hero-photo').trigger('click')
    const viewer = page.get<HTMLDialogElement>('dialog.product-viewer')
    expect(viewer.element.open).toBe(true)
    expect(viewer.get('.viewer-image').attributes('src')).toBe('/images/hero-a-800.webp')
    await viewer.get('.viewer-zoom-in').trigger('click')
    expect(viewer.get('.viewer-image').attributes('style')).toContain('scale(1.25)')
    await viewer.get('.viewer-reset').trigger('click')
    expect(viewer.get('.viewer-image').attributes('style')).toContain('scale(1)')
    await viewer.get('.viewer-close').trigger('click')
    expect(viewer.element.open).toBe(false)
    await page.get('.details .detail-photo').trigger('click')
    expect(viewer.element.open).toBe(true)
    expect(viewer.get('.viewer-image').attributes('src')).toBe('/images/equipment/nte240.webp')
    await viewer.get('.viewer-close').trigger('click')
    await page.get('.hero-photo').trigger('touchstart', { touches: [{ clientX: 50, clientY: 100 }] })
    await page.get('.hero-photo').trigger('touchend', { changedTouches: [{ clientX: 160, clientY: 102 }] })
    expect(page.get('.hero-photo img').attributes('src')).toBe('/images/equipment/nte240.webp')
    await page.get('.hero-photo img').trigger('error')
    expect(page.get('.hero-photo img').attributes('src')).toBe('/images/hero-a-800.webp')
    await page.get('.bottom-contact button').trigger('click')
    const inquiry = page.get<HTMLDialogElement>('dialog.inquiry-dialog')
    expect(inquiry.element.open).toBe(true)
    expect(inquiry.find('.product-photo').exists()).toBe(false)
    expect(inquiry.find('.photo-picker').exists()).toBe(false)
    expect(inquiry.get('.inquiry-channels').findAll('a[href^="tel:"]').map(link => link.attributes('href')))
      .toEqual(portalPhones.map(phone => phone.href))
    expect(inquiry.get('.inquiry-channels').get('img').attributes('src')).toBe(portalWhatsApp.qr)
    await inquiry.get('.dialog-close').trigger('click')
    expect(inquiry.element.open).toBe(false)
  } finally {
    page.unmount()
  }
})

it('renders related stories and cases from build-time props and localized plain descriptions', async () => {
  const ctx = await fixtureContext()
  for (const [locale, backLabel, productName] of [['zh', '返回', '电传动矿用自卸车'], ['ru', 'Назад', 'Карьерный самосвал с электроприводом']] as const) {
    const result = productDetailRouteView(ctx, locale, 'nte240')
    expect(result).toBeTruthy()
    const page = mountIsland(result!.view)
    try {
      expect(page.get('.back').text()).toContain(backLabel)
      expect(page.get('.product-name').text()).toBe(productName)
      const groups = result!.view.storyGroups
      expect(groups.map(group => group.kind)).toEqual(['solution', 'case'])
      expect(groups[0]!.items.map(story => story.code)).toEqual(['roads', 'construction', 'ports'])
      expect(groups[1]!.items.map(story => story.code)).toEqual(['case-001'])
      expect(page.findAll('.stories-section')).toHaveLength(2)
      expect(page.get('.stories-section.case').text()).toContain(locale === 'zh' ? '智利露天矿车队交付' : 'Поставка парка самосвалов в Чили')
    } finally {
      page.unmount()
    }
  }
})

it('renders a product without detail images or rich description using plain text', async () => {
  const ctx = await fixtureContext()
  const result = productDetailRouteView(ctx, 'zh', 'sy75c')
  expect(result).toBeTruthy()
  const view = { ...result!.view, detailImages: [], rich: undefined }
  const page = mountIsland(view)
  try {
    expect(page.find('.details').exists()).toBe(false)
    expect(page.get('.plain').text()).toBe('适合狭窄场地的液压挖掘机。')
    expect(page.find('.thumbs').exists()).toBe(false)
  } finally {
    page.unmount()
  }
})

it('opens the generic page inquiry dialog when the shell dispatches portal:open-inquiry', async () => {
  const ctx = await fixtureContext()
  const result = productDetailRouteView(ctx, 'zh', 'nte240')
  const page = mountIsland(result!.view)
  try {
    const form = page.findComponent(PortalInquiryForm as any)
    const dialog = form.get<HTMLDialogElement>('dialog').element
    expect(dialog.open).toBe(false)
    window.dispatchEvent(new CustomEvent(INQUIRY_OPEN_EVENT))
    await nextTick()
    expect(dialog.open).toBe(true)
  } finally {
    page.unmount()
  }
})
