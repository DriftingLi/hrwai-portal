// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { mount, type VueWrapper } from '@vue/test-utils'
import PortalNavbar from '../PortalNavbar.vue'
import { productCatalogCategories } from '../../../catalog/taxonomy'
import { portalFullLogo, equipmentBrandLogos } from '../../../site/brand'

let wrapper: VueWrapper | undefined
function mountNavbar(props: { locale: 'zh' | 'en' | 'ru'; path: string; hasCases?: boolean }) {
  wrapper = mount(PortalNavbar, { props, attachTo: document.body })
  return wrapper
}

beforeEach(() => {
  window.history.replaceState(null, '', '/')
  document.cookie = 'portal_locale=; max-age=0; path=/'
  if (!HTMLDialogElement.prototype.showModal) {
    HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) { this.setAttribute('open', '') }
  }
  if (!HTMLDialogElement.prototype.close) {
    HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) { this.removeAttribute('open'); this.dispatchEvent(new Event('close')) }
  }
})
afterEach(() => { wrapper?.unmount(); wrapper = undefined; document.body.innerHTML = '' })

describe('PortalNavbar', () => {
  it('uses the static taxonomy and preserves the current category across languages', async () => {
    window.history.replaceState(null, '', '/products?category=forklift-parts')
    const nav = mountNavbar({ locale: 'zh', path: '/products' })
    await nav.vm.$nextTick()
    expect(nav.get('.header-brand img').attributes('src')).toBe(portalFullLogo)
    expect(nav.get('.header-nav a.active').text()).toBe('产品')
    expect(nav.get('.language-nav a[lang="en"]').attributes('href')).toBe('/en/products?category=forklift-parts')
    const toggle = nav.get('[aria-controls="nav-products"]')
    await toggle.trigger('click')
    expect(toggle.attributes('aria-expanded')).toBe('true')
    expect(nav.findAll('#nav-products a').map(a => a.attributes('href'))).toEqual(
      productCatalogCategories.map(category => '/products/' + category.key)
    )
    await nav.get('#nav-products a').trigger('keydown', { key: 'Escape' })
    expect(toggle.attributes('aria-expanded')).toBe('false')
    expect(document.activeElement).toBe(toggle.element)
  })

  it('dispatches the inquiry event from contact buttons on inner pages without navigating away', async () => {
    const events: CustomEvent[] = []
    const listener = (event: Event) => events.push(event as CustomEvent)
    window.addEventListener('portal:open-inquiry', listener)
    for (const path of ['/products', '/en/news', '/ru/products/mining']) {
      const nav = mountNavbar({ locale: path === '/ru/products/mining' ? 'ru' : path === '/en/news' ? 'en' : 'zh', path })
      await nav.get('.header-nav .contact').trigger('click')
      await nav.get('.header-burger').trigger('click')
      expect(nav.get('.header-burger').attributes('aria-expanded')).toBe('true')
      await nav.get('.mobile-links button.contact, .mobile-links button[aria-haspopup]').trigger('click')
      expect(nav.get('.header-burger').attributes('aria-expanded')).toBe('false')
      nav.unmount()
      wrapper = undefined
    }
    window.removeEventListener('portal:open-inquiry', listener)
    expect(events).toHaveLength(6)
    expect(events[0]!.detail).toEqual({ locale: 'zh' })
  })

  it.each(['zh', 'en', 'ru'] as const)('targets the inline form on home pages (%s)', async (locale) => {
    const nav = mountNavbar({ locale, path: '/' + locale })
    for (const target of ['.header-brand', '.drawer-content']) {
      expect(nav.findAll(target + ' .brand-pair img').map(img => img.attributes('src')))
        .toEqual([portalFullLogo, equipmentBrandLogos[locale]])
    }
    expect(nav.findAll('a[href="#inquiry"]')).toHaveLength(3)
    expect(nav.findAll('a[href="/' + locale + '#about"]')).toHaveLength(2)
    expect(nav.get('.header-nav a.active').attributes('href')).toBe('/' + locale)
    expect(nav.find('.header-nav a[href="' + (locale === 'zh' ? '' : '/' + locale) + '/news"]').exists()).toBe(true)
    expect(nav.get('.language-nav [aria-current="true"]').attributes('lang')).toContain(locale)
  })

  it('opens the solution dropdown with presets, preview image and keyboard dismissal', async () => {
    const nav = mountNavbar({ locale: 'zh', path: '/zh' })
    const toggle = nav.get('#toggle-solution')
    await toggle.trigger('keydown', { key: 'ArrowDown' })
    expect(toggle.attributes('aria-expanded')).toBe('true')
    const links = nav.findAll('#nav-solution .story-links a')
    expect(links.map(link => link.attributes('href'))).toContain('/solutions/roads')
    expect(links[0]!.text()).toBe('道路建设')
    await links[1]!.trigger('mouseenter')
    expect(nav.get('#nav-solution img').attributes('src')).toBe('/images/solutions/warehousing.webp')
    await nav.get('.header-nav').trigger('keydown', { key: 'Escape' })
    expect(toggle.attributes('aria-expanded')).toBe('false')
    expect(document.activeElement).toBe(toggle.element)
  })

  it('shows the cases link only when cases exist and marks news/article as active', async () => {
    const noCases = mountNavbar({ locale: 'en', path: '/en/solutions', hasCases: false })
    expect(noCases.find('a[href="/en/cases"]').exists()).toBe(false)
    noCases.unmount()
    const article = mountNavbar({ locale: 'zh', path: '/content/101', hasCases: true })
    expect(article.find('a[href="/cases"]').exists()).toBe(true)
    const newsLink = article.get('.header-nav a[href="/news"]')
    expect(newsLink.classes()).toContain('active')
  })

  it('sets the locale cookie when switching language', async () => {
    const nav = mountNavbar({ locale: 'zh', path: '/zh' })
    await nav.get('.language-nav a[lang="en"]').trigger('click')
    expect(document.cookie).toContain('portal_locale=en')
  })
})