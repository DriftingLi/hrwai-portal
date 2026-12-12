// @vitest-environment nuxt
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { createError, readBody } from 'h3'
import { expect, it, vi } from 'vitest'
import PortalInquiryForm from '~/components/PortalInquiryForm.vue'

it('preserves the inquiry if sending fails and confirms it once accepted', async () => {
  const received = vi.fn()
  const unregister = registerEndpoint('/api/portal/inquiries', {
    method: 'POST',
    handler: async (event) => {
      received(await readBody(event))
      if (received.mock.calls.length === 1) throw createError({ statusCode: 429 })
      return { data: { sent: true } }
    }
  })
  const form = await mountSuspended(PortalInquiryForm, { route: '/zh', props: { locale: 'zh' } })
  try {
    expect(form.get('h2').text()).toBe('填写您的信息，我们会第一时间联系您')
    const dialog = form.get('dialog').element
    expect(dialog.open).toBe(false)
    await form.get('button[aria-haspopup="dialog"]').trigger('click')
    expect(dialog.open).toBe(true)
    const contact = form.get('input[name="contact"]')
    expect(contact.attributes()).toHaveProperty('required')
    expect(form.get('input[name="country"]').attributes()).not.toHaveProperty('required')
    expect(form.get('input[name="industry"]').attributes()).not.toHaveProperty('required')
    expect(form.get('.inquiry-contact small').text()).toContain('WhatsApp')
    await form.get('input[name="name"]').setValue(' 王女士 ')
    await form.get('form').trigger('submit')
    expect(form.get('[role="alert"]').text()).toBe('请输入联系方式。')
    await contact.setValue(' Telegram @example ')
    await form.get('input[name="country"]').setValue(' 中国 ')
    await form.get('input[name="industry"]').setValue(' 仓储物流 ')
    await form.get('textarea').setValue(' 咨询电动叉车 ')
    await form.get('form').trigger('submit')
    expect(form.get('[role="alert"]').text()).toContain('请输入有效的电子邮箱')
    expect(contact.attributes('aria-invalid')).toBe('true')
    expect(received).not.toHaveBeenCalled()
    await contact.setValue(' +86 138 0013 8000 ')
    expect(contact.attributes('aria-invalid')).toBeUndefined()
    await form.get('form').trigger('submit')
    await vi.waitFor(() => expect(form.get('[role="alert"]').text()).toContain('提交过于频繁'))
    expect(form.get('textarea').element.value).toBe(' 咨询电动叉车 ')
    await form.get('form').trigger('submit')
    await vi.waitFor(() => expect(form.get('[role="status"]').text()).toContain('已收到您的需求'))

    expect(received).toHaveBeenCalledTimes(2)
    expect(received).toHaveBeenLastCalledWith({
      name: '王女士', contact: '+86 138 0013 8000', message: '咨询电动叉车', country: '中国', industry: '仓储物流'
    })
    await form.get('button[aria-label="关闭"]').trigger('click')
    expect(dialog.open).toBe(false)
  } finally {
    unregister()
    form.unmount()
  }
})

it('keeps inline fields after a server failure and accepts email on retry', async () => {
  const form = await mountSuspended(PortalInquiryForm, { route: '/zh', props: { locale: 'zh', inline: true } })
  const request = vi.fn()
  const unregister = registerEndpoint('/api/portal/inquiries', {
    method: 'POST',
    handler: () => {
      request()
      if (request.mock.calls.length === 1) throw createError({ statusCode: 503 })
      return { data: { sent: true } }
    }
  })
  try {
    expect(form.find('dialog').exists()).toBe(false)
    expect(form.get('h2').text()).toBe('想了解哪类设备？')
    await form.get('input[name="name"]').setValue('Test')
    await form.get('input[name="contact"]').setValue('test@example.com')
    await form.get('textarea').setValue('NTE240')
    await form.get('form').trigger('submit')
    await vi.waitFor(() => expect(form.get('[role="alert"]').text()).toContain('暂时无法提交'))
    expect(form.get('textarea').element.value).toBe('NTE240')
    await form.get('form').trigger('submit')
    await vi.waitFor(() => expect(form.get('[role="status"]').text()).toContain('已收到'))
    expect(request).toHaveBeenCalledTimes(2)
  } finally {
    unregister()
    form.unmount()
  }
})
