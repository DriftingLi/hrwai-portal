// @vitest-environment happy-dom
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, expect, it, vi } from 'vitest'
import BuybackForm from '../BuybackForm.vue'

afterEach(() => vi.unstubAllGlobals())

async function filledForm(apiBase = '') {
  const form = mount(BuybackForm, { props: { apiBase } })
  await form.get('[name=name]').setValue(' 王先生 ')
  await form.get('[name=city]').setValue('哈尔滨')
  await form.get('[name=phone]').setValue('13800138000')
  return form
}

it('preserves batch details after rate limiting and confirms only acknowledged delivery', async () => {
  const post = vi.fn()
    .mockResolvedValueOnce(new Response('', { status: 429 }))
    .mockResolvedValueOnce(Response.json({ data: { sent: false } }))
    .mockResolvedValueOnce(Response.json({ data: { sent: true } }))
  vi.stubGlobal('fetch', post)
  const form = await filledForm()
  await form.findAll('button')[1]!.trigger('click')
  await form.get('[name=quantity]').setValue('8')
  await form.get('textarea').setValue('电动叉车')
  for (const feedback of ['提交过于频繁', '未能提交', '已收到估价申请']) {
    await form.get('form').trigger('submit')
    await flushPromises()
    expect(form.text()).toContain(feedback)
  }
  expect(post.mock.calls[2]![0]).toBe('/api/portal/inquiries')
  expect(JSON.parse(post.mock.calls[2]![1].body)).toMatchObject({
    name: '王先生', contact: '+8613800138000', country: '中国',
    message: '【二手设备回收】批量处置\n设备类型：叉车\n数量：8 台\n设备所在地：哈尔滨\n补充说明：电动叉车'
  })
})

it('rejects invalid phone numbers and ignores a hidden batch count', async () => {
  const post = vi.fn().mockRejectedValue(new Error('offline'))
  vi.stubGlobal('fetch', post)
  const form = await filledForm()
  await form.findAll('button')[1]!.trigger('click')
  await form.get('[name=quantity]').setValue('5')
  await form.findAll('button')[0]!.trigger('click')
  await form.get('[name=phone]').setValue('123')
  await form.get('form').trigger('submit')
  expect(post).not.toHaveBeenCalled()
  await form.get('[name=phone]').setValue('13800138000')
  await form.get('form').trigger('submit')
  await flushPromises()
  expect(JSON.parse(post.mock.calls[0]![1].body).message).toContain('数量：1 台')
  expect(form.text()).toContain('未能提交')
})

it.each([
  ['en', 'Truck', 'Reach truck', 'United Kingdom', '+442079460958'],
  ['ru', 'Рич', 'Ричтрак', 'Казахстан', '+77011234567']
] as const)('searches by localized label and submits the actual country in %s', async (locale, term, label, country, phone) => {
  const post = vi.fn().mockResolvedValue(Response.json({ data: { sent: true } }))
  vi.stubGlobal('fetch', post)
  const form = mount(BuybackForm, { props: { locale } })
  await form.get('[aria-haspopup=listbox]').trigger('click')
  expect(form.findAll('[role=option]')).toHaveLength(20)
  const search = form.get('[role=combobox]')
  await search.setValue(term)
  await search.trigger('keydown', { key: 'Enter' })
  expect(form.get('[aria-haspopup=listbox]').text()).toContain(label)
  await form.get('[name=country]').setValue(country)
  await form.get('[name=city]').setValue('City')
  await form.get('[name=phone]').setValue(phone)
  await form.get('[name=name]').setValue('Test')
  await form.get('form').trigger('submit')
  await flushPromises()
  expect(JSON.parse(post.mock.calls[0]![1].body)).toMatchObject({
    country, contact: phone, message: expect.stringContaining('前移式叉车')
  })
  form.unmount()
})

it('cancels keyboard selection and allows an unlisted equipment type', async () => {
  const form = await filledForm()
  const trigger = form.get('[aria-haspopup=listbox]')
  await trigger.trigger('click')
  await form.get('[role=combobox]').trigger('keydown', { key: 'ArrowDown' })
  await form.get('[role=combobox]').trigger('keydown', { key: 'Escape' })
  expect(trigger.text()).toBe('叉车')
  await trigger.trigger('click')
  await form.get('[role=combobox]').setValue('未列出的名称')
  await form.get('[role=option]').trigger('click')
  expect(trigger.text()).toBe('其他设备')
  form.unmount()
})

it('uploads only to the independent API and sends a stable receipt on trade-in retry', async () => {
  const post = vi.fn()
    .mockResolvedValueOnce(Response.json({ data: { ticket: 'receipt' } }))
    .mockResolvedValueOnce(new Response('', { status: 429 }))
    .mockResolvedValueOnce(Response.json({ data: { sent: true } }))
  vi.stubGlobal('fetch', post)
  vi.stubGlobal('createImageBitmap', async () => ({ width: 900, height: 600, close() {} }))
  const context = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    fillRect() {}, drawImage() {}
  } as unknown as CanvasRenderingContext2D)
  const compress = vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(callback => callback(new Blob(['jpeg'], { type: 'image/jpeg' })))
  const url = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:preview')
  const form = await filledForm('https://api.example.test')
  try {
    await form.get('[name=trade]').setValue(true)
    await form.get('[name=replacement]').setValue('SY75C')
    const input = form.get('input[type=file]')
    Object.defineProperty(input.element, 'files', { value: [new File(['raw'], 'example.png', { type: 'image/png' })] })
    await input.trigger('change')
    await flushPromises()
    expect(form.find('img').exists()).toBe(true)
    expect(post).not.toHaveBeenCalled()
    for (let i = 0; i < 2; i++) {
      await form.get('form').trigger('submit')
      await flushPromises()
    }
    expect(post.mock.calls.map(call => String(call[0]))).toEqual([
      'https://api.example.test/api/portal/buyback/photos', '/api/portal/inquiries', '/api/portal/inquiries'
    ])
    expect(post.mock.calls[0]![1].body.getAll('photos')).toHaveLength(1)
    const payload = JSON.parse(post.mock.calls[1]![1].body)
    expect(payload.buyback).toMatchObject({ ticket: 'receipt', replacement: 'SY75C', quantity: 1 })
    expect(payload.buyback.request_id).toBeTruthy()
    expect(post.mock.calls[2]![1].body).toEqual(post.mock.calls[1]![1].body)
    expect(form.text()).toContain('已收到估价申请')
  } finally {
    form.unmount()
    context.mockRestore()
    compress.mockRestore()
    url.mockRestore()
  }
})
