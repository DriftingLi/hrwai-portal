// @vitest-environment nuxt
import { describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import PortalNavbar from '~/components/PortalNavbar.vue'

describe('PortalNavbar', () => {
  it('links to the redesigned Chinese sections and preserves the section when switching languages', async () => {
    const nav = await mountSuspended(PortalNavbar, { route: '/zh#products' })
    expect(nav.find('.header-brand').text()).toBe('和润天下/工程车之家')
    expect(nav.findAll('.header-nav a').map((link) => link.attributes('href'))).toEqual([
      '/zh#products', '/news', '#footer'
    ])
    expect(nav.get('.header-nav a.active').text()).toBe('产品展示')
    expect(nav.get('.language-nav a').attributes('href')).toBe('/en#products')
    nav.unmount()
  })

  it('switches from an English article to the Chinese archive', async () => {
    const nav = await mountSuspended(PortalNavbar, { route: '/en/content/5' })
    expect(nav.get('.header-brand').text()).toBe('HRWAI / Construction Equipment Hub')
    expect(nav.get('.header-nav a.active').attributes('href')).toBe('/en/news')
    expect(nav.get('.language-nav a').attributes('href')).toBe('/news')
    nav.unmount()
  })
})
