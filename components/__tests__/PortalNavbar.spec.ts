// @vitest-environment nuxt
import { describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import PortalNavbar from '~/components/PortalNavbar.vue'

describe('PortalNavbar', () => {
  it('links to the redesigned Chinese sections and preserves the section when switching languages', async () => {
    const nav = await mountSuspended(PortalNavbar, { route: '/zh#products' })
    expect(nav.find('.header-brand').text()).toBe('和润天下 / 工程车之家')
    expect(nav.findAll('.header-nav a').map((link) => link.attributes('href'))).toEqual([
      '/zh#products', '/news', '#footer'
    ])
    expect(nav.get('.header-nav a.active').text()).toBe('产品展示')
    expect(nav.get('.language-nav a').attributes('href')).toBe('/en#products')
    nav.unmount()
  })

  it('switches from an English article to the Chinese archive', async () => {
    const nav = await mountSuspended(PortalNavbar, { route: '/en/content/5' })
    expect(nav.get('.header-brand').text()).toBe('HRWAI-TECH / Heavy Equipment Home')
    expect(nav.get('.header-nav a.active').attributes('href')).toBe('/en/news')
    expect(nav.get('.language-nav a').attributes('href')).toBe('/news')
    expect(nav.get('.language-nav a[lang="ru"]').attributes('href')).toBe('/ru/news')
    expect(nav.get('.language-nav a[lang="ru"]').text()).toBe('Русский')
    nav.unmount()
  })

  it('links the Russian navigation to its own news archive', async () => {
    const nav = await mountSuspended(PortalNavbar, { route: '/ru' })
    expect(nav.get('.header-brand').text()).toBe('HRWAI-TECH / Центр спецтехники')
    expect(nav.findAll('.header-nav a').map((link) => link.text())).toEqual([
      'Каталог техники', 'Новости', 'Контакты'
    ])
    expect(nav.findAll('.header-nav a').map((link) => link.attributes('href'))).toContain('/ru/news')
    expect(nav.get('.language-nav [aria-current="true"]').text()).toBe('Русский')
    expect(nav.get('.language-nav a[lang="en"]').attributes('href')).toBe('/en')
    nav.unmount()
  })
})
