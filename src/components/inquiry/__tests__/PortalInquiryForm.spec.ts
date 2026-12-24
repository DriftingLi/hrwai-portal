// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import PortalInquiryForm from '../PortalInquiryForm.vue'
import { INQUIRY_OPEN_EVENT } from '../events'

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}

it('keeps the dial panel open during scrollbar drags and dismisses it outside', async () => {
  const form = mount(PortalInquiryForm, { attachTo: document.body, props: { locale: 'zh', inline: true } })
  try {
    const trigger = form.get('.dial-trigger')
    await trigger.trigger('click')
    const list = form.get('[role="listbox"]')
    await list.trigger('pointerdown')
    await form.get('[role="combobox"]').trigger('focusout', { relatedTarget: null })
    await list.trigger('scroll')
    await list.trigger('pointerup')
    expect(trigger.attributes('aria-expanded')).toBe('true')
    await form.get('h2').trigger('pointerdown')
    expect(trigger.attributes('aria-expanded')).toBe('false')
    await trigger.trigger('click')
    await form.get('input[name="contact"]').trigger('focusin')
    expect(trigger.attributes('aria-expanded')).toBe('false')
  } finally {
    form.unmount()
  }
})

it('preserves the inquiry on 429 and confirms it once accepted via fetch', async () => {
  const received: unknown[] = []
  const fetchMock = vi.fn(async (_url: string, init?: RequestInit) => {
    received.push(JSON.parse(String(init?.body)))
    if (received.length === 1) return jsonResponse({ code: 429, message: 'too many' }, 429)
    return jsonResponse({ data: { sent: true } })
  })
  vi.stubGlobal('fetch', fetchMock)
  const form = mount(PortalInquiryForm, { attachTo: document.body, props: { locale: 'zh' } })
  try {
    expect(form.get('h2').text()).toBe('填写您的信息，我们会第一时间联系您')
    const dialog = form.get('dialog').element as HTMLDialogElement
    expect(dialog.open).toBe(false)
    await form.get('button[aria-haspopup="dialog"]').trigger('click')
    expect(dialog.open).toBe(true)
    const contact = form.get('input[name="contact"]')
    expect(contact.attributes()).toHaveProperty('required')
    const country = form.get<HTMLInputElement>('input[name="country"]')
    expect(country.attributes()).toHaveProperty('required')
    expect(form.get('input[name="industry"]').attributes()).not.toHaveProperty('required')
    await form.get('input[name="name"]').setValue(' 王女士 ')
    await form.get('form').trigger('submit')
    expect(form.get('[role="alert"]').text()).toBe('请输入联系方式。')
    await contact.setValue(' Telegram @example ')
    await form.get('.dial-trigger').trigger('click')
    await form.get('[role="combobox"]').setValue('CA')
    await form.get('[role="combobox"]').trigger('keydown', { key: 'Enter' })
    expect(country.element.value).toBe('加拿大')
    await form.get('.dial-trigger').trigger('click')
    await form.get('[role="combobox"]').setValue('+86')
    await form.get('[role="option"]').trigger('click')
    expect(form.get('.dial-trigger').text()).toContain('+86')
    expect(country.element.value).toBe('中国')
    await form.get('input[name="industry"]').setValue(' 仓储物流 ')
    await form.get('textarea').setValue(' 咨询电动叉车 ')
    await form.get('form').trigger('submit')
    expect(form.get('[role="alert"]').text()).toContain('请输入有效的 WhatsApp')
    expect(contact.attributes('aria-invalid')).toBe('true')
    expect(fetchMock).not.toHaveBeenCalled()
    await contact.setValue(' 138 0013 8000 ')
    await form.get('form').trigger('submit')
    await vi.waitFor(() => expect(form.get('[role="alert"]').text()).toContain('提交过于频繁'))
    expect(form.get('textarea').element.value).toBe(' 咨询电动叉车 ')
    await form.get('form').trigger('submit')
    await vi.waitFor(() => expect(form.get('[role="status"]').text()).toContain('已收到您的需求'))
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(fetchMock.mock.calls[0]![0]).toBe('/api/portal/inquiries')
    expect(fetchMock.mock.calls[0]![1]?.method).toBe('POST')
    expect(received.at(-1)).toEqual({
      name: '王女士', contact: '+8613800138000', message: '咨询电动叉车', country: '中国', industry: '仓储物流'
    })
    await form.get('button[aria-label="关闭"]').trigger('click')
    expect(dialog.open).toBe(false)
  } finally {
    form.unmount()
    vi.unstubAllGlobals()
  }
})

it('keeps inline fields after a server failure and accepts email on retry', async () => {
  const request = vi.fn()
  vi.stubGlobal('fetch', vi.fn(async () => {
    request()
    if (request.mock.calls.length === 1) return jsonResponse({ code: 503 }, 503)
    return jsonResponse({ data: { sent: true } })
  }))
  const form = mount(PortalInquiryForm, { attachTo: document.body, props: { locale: 'zh', inline: true } })
  try {
    expect(form.find('dialog').exists()).toBe(false)
    expect(form.get('h2').text()).toBe('想了解哪类产品？')
    await form.get('input[name="name"]').setValue('Test')
    await form.get('.contact-methods button:last-child').trigger('click')
    expect(form.find('.dial-trigger').exists()).toBe(false)
    await form.get('input[type="email"]').setValue('test@example.com')
    await form.get('textarea').setValue('NTE240')
    await form.get('form').trigger('submit')
    expect(request).not.toHaveBeenCalled()
    await form.get('input[name="country"]').setValue('Canada')
    await form.get('form').trigger('submit')
    await vi.waitFor(() => expect(form.get('[role="alert"]').text()).toContain('暂时无法提交'))
    expect(form.get('textarea').element.value).toBe('NTE240')
    await form.get('form').trigger('submit')
    await vi.waitFor(() => expect(form.get('[role="status"]').text()).toContain('已收到'))
    expect(request).toHaveBeenCalledTimes(2)
  } finally {
    form.unmount()
    vi.unstubAllGlobals()
  }
})

it('opens from the portal:open-inquiry window event and sends source metadata', async () => {
  const body = vi.fn()
  vi.stubGlobal('fetch', vi.fn(async (_url: string, init?: RequestInit) => {
    body(JSON.parse(String(init?.body)))
    return jsonResponse({ data: { sent: true } })
  }))
  const form = mount(PortalInquiryForm, { attachTo: document.body, props: { locale: 'en', subject: 'NTE240', source: { source_type: 'product', source_code: 'nte240' }, buttonOnly: true, dialogOnly: true } })
  try {
    const dialog = form.get('dialog').element as HTMLDialogElement
    expect(dialog.open).toBe(false)
    window.dispatchEvent(new CustomEvent(INQUIRY_OPEN_EVENT))
    await nextTick()
    expect(dialog.open).toBe(true)
    expect((form.get('textarea').element as HTMLTextAreaElement).value).toBe('NTE240 — ')
    await form.get('input[name="name"]').setValue('Alex')
    await form.get('input[name="country"]').setValue('Chile')
    await form.get('.dial-trigger').trigger('click')
    await form.get('[role="combobox"]').setValue('CL')
    await form.get('[role="combobox"]').trigger('keydown', { key: 'Enter' })
    await form.get('input[name="contact"]').setValue('9 1234 5678')
    await form.get('textarea').setValue('NTE240 — need 2 units')
    await form.get('form').trigger('submit')
    await vi.waitFor(() => expect(form.get('[role="status"]').text()).toContain('received'))
    expect(body).toHaveBeenCalledWith({ source_type: 'product', source_code: 'nte240', locale: 'en', name: 'Alex', contact: '+56912345678', message: 'NTE240 — need 2 units', country: 'Chile', industry: '' })
  } finally {
    form.unmount()
    vi.unstubAllGlobals()
  }
})
it('scrolls and focuses the inline form when the shell dispatches portal:open-inquiry', async () => {
  const form = mount(PortalInquiryForm, { attachTo: document.body, props: { locale: 'zh', inline: true } })
  try {
    const nameInput = form.get('input[name="name"]').element as HTMLInputElement
    expect(document.activeElement).not.toBe(nameInput)
    window.dispatchEvent(new CustomEvent(INQUIRY_OPEN_EVENT))
    await nextTick()
    expect(document.activeElement).toBe(nameInput)
  } finally {
    form.unmount()
  }
})
