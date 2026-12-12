// @vitest-environment nuxt
import { describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import PortalFooter from '~/components/PortalFooter.vue'
import { portalFullLogo, equipmentBrandLogos } from '~/config/portalBrand'
import { portalEmail, portalPhones, portalWhatsApp } from '~/config/portalContacts'

const headings = {
  zh: ['快速链接', '微信 · 扫码关注', '联系我们'],
  en: ['Explore', 'Find us on WeChat', 'Contact'],
  ru: ['Полезные ссылки', 'Мы в WeChat', 'Контакты']
} as const
const chats = { zh: '发起 WhatsApp 聊天', en: 'Chat on WhatsApp', ru: 'Написать в WhatsApp' } as const

describe('PortalFooter', () => {
  it.each([
    ['/zh', 'zh'],
    ['/en', 'en'],
    ['/ru', 'ru']
  ] as const)('keeps one WhatsApp action and localized columns on %s', async (route, locale) => {
    const footer = await mountSuspended(PortalFooter, { route })
    try {
      expect(footer.findAll('.footer-brand img').map(img => img.attributes('src')))
        .toEqual([portalFullLogo, equipmentBrandLogos[locale]])
      const chat = footer.findAll('.footer-chat')
      expect(chat).toHaveLength(1)
      expect(chat[0]!.attributes('href')).toBe(portalWhatsApp.href)
      expect(chat[0]!.text()).toContain(chats[locale])
      expect(footer.get('.footer-whatsapp-number').text()).toBe(portalWhatsApp.displayNumber)
      expect(footer.get('.footer-whatsapp-qr img').attributes('src')).toBe(portalWhatsApp.qr)
      const [links, wechat, contact] = headings[locale]
      expect(footer.findAll('.footer-grid h2').map(heading => heading.text())).toEqual([links, contact])
      expect(footer.get('.footer-reach details:last-child summary').text()).toBe(wechat)
      expect(footer.findAll('details[open]')).toHaveLength(0)
      expect(footer.text()).not.toContain('WhatsApp Number')
    } finally {
      footer.unmount()
    }
  })

  it('lists the phone, email, and ICP record for the Chinese page', async () => {
    const footer = await mountSuspended(PortalFooter, { route: '/zh' })
    try {
      expect(footer.get('.footer-phones a').attributes('href')).toBe(portalPhones[0].href)
      expect(footer.get('.footer-phones a').text()).toBe(portalPhones[0].local)
      expect(footer.get('a[href="mailto:' + portalEmail + '"]').text()).toBe(portalEmail)
      expect(footer.get('.footer-legal a').attributes('href')).toContain('beian.miit.gov.cn')
      expect(footer.get('.footer-legal a').attributes('lang')).toBe('zh-CN')
    } finally {
      footer.unmount()
    }
  })
})
