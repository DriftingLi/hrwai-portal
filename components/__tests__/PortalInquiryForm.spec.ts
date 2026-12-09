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
    expect(form.get('input[name="contact"]').attributes('placeholder')).toBeUndefined()
    await form.get('input[name="name"]').setValue(' 王女士 ')
    await form.get('input[name="contact"]').setValue(' Telegram @example ')
    await form.get('textarea').setValue(' 咨询电动叉车 ')
    await form.get('form').trigger('submit')
    await vi.waitFor(() => expect(form.get('[role="alert"]').text()).toContain('提交过于频繁'))
    expect(form.get('textarea').element.value).toBe(' 咨询电动叉车 ')
    await form.get('form').trigger('submit')
    await vi.waitFor(() => expect(form.get('[role="status"]').text()).toContain('已收到您的需求'))

    expect(received).toHaveBeenCalledTimes(2)
    expect(received).toHaveBeenLastCalledWith({ name: '王女士', contact: 'Telegram @example', message: '咨询电动叉车' })
    await form.get('button[aria-label="关闭"]').trigger('click')
    expect(dialog.open).toBe(false)
  } finally {
    unregister()
    form.unmount()
  }
})
