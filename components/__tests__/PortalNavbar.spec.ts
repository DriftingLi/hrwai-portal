// @vitest-environment nuxt
import { describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import PortalNavbar from '~/components/PortalNavbar.vue'

describe('PortalNavbar', () => {
  it('links to the redesigned Chinese sections and preserves the section when switching languages', async () => {
    const nav = await mountSuspended(PortalNavbar, { route: '/products?category=forklift-parts' })
    expect(nav.find('.header-brand').text()).toBe('和润天下 / 工程车之家')
    expect(nav.findAll('.header-nav a').map((link) => link.attributes('href'))).toEqual([
      '/zh', '/products', '/news', '/products?category=forklift-parts#footer'
    ])
    expect(nav.get('.header-nav a.active').text()).toBe('产品')
    expect(nav.get('.language-nav a').attributes('href')).toBe('/en/products?category=forklift-parts')
    nav.unmount()
  })

  it('highlights only Contact when the URL points to the footer', async () => {
    const nav = await mountSuspended(PortalNavbar, { route: '/news#footer' })
    expect(nav.findAll('.header-nav a.active').map(link => link.text())).toEqual(['联系我们'])
    expect(nav.get('.header-nav a.active').attributes('aria-current')).toBe('location')
    nav.unmount()
  })

  it('switches from an English article to the Chinese archive', async () => {
    const nav = await mountSuspended(PortalNavbar, { route: '/en/content/5' })
    expect(nav.get('.header-brand').text()).toBe('HRWAI-TECH / Heavy Equipment Home')
    expect(nav.get('.header-nav a.active').attributes('href')).toBe('/en/news')
    expect(nav.get('.header-nav a.active').text()).toBe('News')
    expect(nav.get('.language-nav a').attributes('href')).toBe('/news')
    expect(nav.get('.language-nav a[lang="ru"]').attributes('href')).toBe('/ru/news')
    expect(nav.get('.language-nav a[lang="ru"]').text()).toBe('Русский')
    nav.unmount()
  })

  it('keeps Home in the English navigation', async () => {
    const nav = await mountSuspended(PortalNavbar, { route: '/en/products' })
    expect(nav.findAll('.header-nav a').map((link) => link.text())).toEqual(['Home', 'Products', 'News', 'Contact'])
    expect(nav.findAll('.header-nav a').map((link) => link.attributes('href'))).toEqual([
      '/en', '/en/products', '/en/news', '/en/products#footer'
    ])
    nav.unmount()
  })

  it('links the Russian navigation to its own news archive', async () => {
    const nav = await mountSuspended(PortalNavbar, { route: '/ru' })
    expect(nav.get('.header-brand').text()).toBe('HRWAI-TECH / Центр спецтехники')
    expect(nav.findAll('.header-nav a').map((link) => link.text())).toEqual([
      'Главная', 'Продукция', 'Новости', 'Контакты'
    ])
    expect(nav.findAll('.header-nav a').map((link) => link.attributes('href'))).toContain('/ru/news')
    expect(nav.get('.header-nav a.active').attributes('href')).toBe('/ru')
    expect(nav.get('.language-nav [aria-current="true"]').text()).toBe('Русский')
    expect(nav.get('.language-nav a[lang="en"]').attributes('href')).toBe('/en')
    nav.unmount()
  })
})
