// @vitest-environment nuxt
import { describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import PortalNavbar from '~/components/PortalNavbar.vue'
import { productCatalogCategories } from '~/config/productTaxonomy'
import { portalFullLogo, equipmentBrandLogos } from '~/config/portalBrand'

describe('PortalNavbar', () => {
  it('uses the live taxonomy and preserves the current category across languages', async () => {
    const nav = await mountSuspended(PortalNavbar, { route: '/products?category=forklift-parts' })
    expect(nav.get('.header-brand img').attributes('src')).toBe(portalFullLogo)
    expect(nav.get('.header-nav a.active').text()).toBe('设备目录')
    expect(nav.get('.language-nav a[lang="en"]').attributes('href')).toBe('/en/products?category=forklift-parts')
    const toggle = nav.get('[aria-controls="nav-products"]')
    await toggle.trigger('click')
    expect(toggle.attributes('aria-expanded')).toBe('true')
    expect(nav.findAll('#nav-products a').map(a => a.attributes('href'))).toEqual(
      productCatalogCategories.map(c => '/products/' + c.key)
    )
    await nav.get('#nav-products a').trigger('keydown', { key: 'Escape' })
    expect(toggle.attributes('aria-expanded')).toBe('false')
    nav.unmount()
  })

  it.each(['/products', '/en/news', '/ru/products/mining'])('opens a dialog on %s without navigating away', async (route) => {
    const nav = await mountSuspended(PortalNavbar, { route })
    await nav.get('.header-nav .contact').trigger('click')
    const dialog = nav.get('.inquiry-dialog').element as HTMLDialogElement
    expect(dialog.open).toBe(true)
    await nav.get('.inquiry-close').trigger('click')
    await nav.get('.header-burger').trigger('click')
    expect(nav.get('.header-burger').attributes('aria-expanded')).toBe('true')
    await nav.get('.mobile-links button').trigger('click')
    expect(nav.get('.header-burger').attributes('aria-expanded')).toBe('false')
    expect(dialog.open).toBe(true)
    nav.unmount()
  })

  it.each(['zh', 'en', 'ru'] as const)('targets the inline form on /%s', async locale => {
    const nav = await mountSuspended(PortalNavbar, { route: '/' + locale })
    for (const target of ['.header-brand', '.drawer-content']) {
      expect(nav.findAll(target + ' .brand-pair img').map(img => img.attributes('src')))
        .toEqual([portalFullLogo, equipmentBrandLogos[locale]])
    }
    expect(nav.findAll('a[href="#inquiry"]')).toHaveLength(3)
    expect(nav.findAll('a[href="/' + locale + '#about"]')).toHaveLength(2)
    expect(nav.find('.inquiry-dialog').exists()).toBe(false)
    expect(nav.get('.header-nav a.active').attributes('href')).toBe('/' + locale)
    expect(nav.find('.header-nav a[href="' + (locale === 'zh' ? '' : '/' + locale) + '/news"]').exists()).toBe(true)
    expect(nav.get('.language-nav [aria-current="true"]').attributes('lang')).toContain(locale)
    nav.unmount()
  })
})
