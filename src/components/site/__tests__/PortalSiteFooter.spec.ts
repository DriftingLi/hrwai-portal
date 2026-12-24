// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import PortalSiteFooter from '../PortalSiteFooter.vue'
import { portalFullLogo, equipmentBrandLogos } from '../../../site/brand'
import { portalEmail, portalPhones, portalWhatsApp } from '../contacts'

const headings = {
  zh: ['快速链接', '联系我们'],
  en: ['Explore', 'Contact'],
  ru: ['Полезные ссылки', 'Контакты']
} as const
const chats = { zh: '发起 WhatsApp 聊天', en: 'Chat on WhatsApp', ru: 'Написать в WhatsApp' } as const

describe('PortalSiteFooter', () => {
  it.each([
    ['zh', '/zh'],
    ['en', '/en'],
    ['ru', '/ru']
  ] as const)('keeps one WhatsApp action and localized columns for %s', (locale, home) => {
    const footer = mount(PortalSiteFooter, { props: { locale, icp: '粤ICP备2026161235号-1' } })
    expect(footer.findAll('.footer-brand img').map(img => img.attributes('src')))
      .toEqual([portalFullLogo, equipmentBrandLogos[locale]])
    const chat = footer.findAll('.footer-chat')
    expect(chat).toHaveLength(1)
    expect(chat[0]!.attributes('href')).toBe(portalWhatsApp.href)
    expect(chat[0]!.text()).toContain(chats[locale])
    expect(footer.get('.footer-whatsapp-number').text()).toBe(portalWhatsApp.displayNumber)
    expect(footer.get('.footer-whatsapp-qr img').attributes('src')).toBe(portalWhatsApp.qr)
    expect(footer.findAll('.footer-grid h2').map(heading => heading.text())).toEqual(headings[locale])
    expect(footer.get('.footer-phones').text()).toContain('09:00–18:00')
    expect(footer.findAll('.footer-qr img')).toHaveLength(3)
    expect(footer.find('details').exists()).toBe(false)
    expect(footer.text()).not.toContain('WhatsApp Number')
    expect(footer.get('.footer-brand').attributes('href')).toBe(home)
    expect(footer.find('.footer-links a[href="' + home + '#about"]').exists()).toBe(true)
    footer.unmount()
  })

  it('lists the phone, email, ICP record and localized archive link for Chinese', () => {
    const footer = mount(PortalSiteFooter, { props: { locale: 'zh', icp: '粤ICP备2026161235号-1' } })
    expect(footer.get('.footer-phones a').attributes('href')).toBe(portalPhones[0].href)
    expect(footer.get('.footer-phones a').text()).toBe(portalPhones[0].local)
    expect(footer.get('a[href="mailto:' + portalEmail + '"]').text()).toBe(portalEmail)
    expect(footer.get('.footer-legal a').attributes('href')).toContain('beian.miit.gov.cn')
    expect(footer.get('.footer-legal a').attributes('lang')).toBe('zh-CN')
    expect(footer.find('.footer-links a[href="/news"]').exists()).toBe(true)
    expect(footer.find('.footer-links a[href="/products"]').exists()).toBe(true)
    footer.unmount()
  })

  it('omits the ICP link when empty and shows the back-to-top button only past one viewport', async () => {
    const scrollTo = vi.fn()
    Object.defineProperty(window, 'scrollTo', { value: scrollTo, writable: true, configurable: true })
    Object.defineProperty(window, 'innerHeight', { value: 800, writable: true, configurable: true })
    Object.defineProperty(window, 'scrollY', { value: 0, writable: true, configurable: true })
    const wrapper = mount(PortalSiteFooter, { props: { locale: 'en', icp: '' }, attachTo: document.body })
    expect(wrapper.find('.footer-legal a').exists()).toBe(false)
    expect(wrapper.get('.back-top').isVisible()).toBe(false)
    Object.defineProperty(window, 'scrollY', { value: 900, writable: true, configurable: true })
    window.dispatchEvent(new Event('scroll'))
    await wrapper.vm.$nextTick()
    expect(wrapper.get('.back-top').isVisible()).toBe(true)
    await wrapper.get('.back-top').trigger('click')
    expect(scrollTo).toHaveBeenCalledWith(expect.objectContaining({ top: 0 }))
    wrapper.unmount()
  })
})