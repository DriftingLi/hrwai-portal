// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { expect, it } from 'vitest'
import type { PortalProduct } from '../../../catalog/types'
import { createPortalContext } from '../../../snapshot/runtime'
import SolutionGuide from '../SolutionGuide.vue'
import { buildSolutionGuideData } from '../solution-guide-data'

async function fixtureProducts(): Promise<PortalProduct[]> {
  const ctx = await createPortalContext({ PORTAL_SITE_URL: 'https://www.hrwai.cn', PORTAL_SNAPSHOT_MODE: 'fixture' })
  return ctx.snapshot.products as unknown as PortalProduct[]
}

it('shows a mixed selection and filters models by task from build-time data', async () => {
  const data = buildSolutionGuideData('mining', 'en', await fixtureProducts())!
  const page = mount(SolutionGuide, { props: { data, locale: 'en' }, attachTo: document.body })
  try {
    const links = () => page.findAll('.model-image').map(link => link.attributes('href'))
    const initial = links()
    expect(initial).toEqual(['/en/product/zgyx-420ta-1', '/en/product/nte240'])
    const buttons = page.findAll('.filters button')
    expect(buttons.map(button => button.text())).toEqual(['Highlights', 'Drilling', 'Haulage'])
    const haulage = buttons.find(button => button.text() === 'Haulage')!
    await haulage.trigger('click')
    expect(haulage.attributes('aria-pressed')).toBe('true')
    expect(links()).toEqual(['/en/product/nte240'])
    await buttons[0]!.trigger('click')
    expect(links()).toEqual(initial)
  } finally {
    page.unmount()
  }
})

it('matches road equipment to each construction stage and shows stage notes', async () => {
  const ids = ['sy215c-s', '717gf', 'prd-000347', 'prd-000359', 'prd-000352', 'prd-000351',
    'prd-000357', 'prd-000348', 'prd-000358', 'prd-000355', 'prd-000361']
  const synthetic = ids.map(id => ({ id, category: 'excavators', image: '/sample.webp', model: id, name: { zh: id, en: id, ru: id } })) as unknown as PortalProduct[]
  const data = buildSolutionGuideData('roads', 'zh', synthetic)!
  const page = mount(SolutionGuide, { props: { data, locale: 'zh' }, attachTo: document.body })
  try {
    const buttons = page.findAll('.filters button')
    expect(buttons).toHaveLength(8)
    const stages = [[0], [1], [2], [3, 4], [5, 6, 7], [8], [9]]
    for (const [index, products] of stages.entries()) {
      await buttons[index + 1]!.trigger('click')
      expect(page.get('.stage-note').text()).toBeTruthy()
      expect(page.findAll('.model-image').map(link => link.attributes('href'))).toEqual(products.map(i => '/product/' + ids[i]))
    }
    await buttons[0]!.trigger('click')
    expect(page.find('.stage-note').exists()).toBe(false)
    expect(page.findAll('.model-image').map(link => link.attributes('href'))).toEqual([
      '/product/sy215c-s', '/product/717gf', '/product/prd-000347', '/product/prd-000359', '/product/prd-000351', '/product/prd-000358',
    ])
    expect(page.findAll('.points a').map(link => link.attributes('href'))).toHaveLength(3)
    await page.get('.model-card .inquiry-button').trigger('click')
    expect(page.get<HTMLDialogElement>('dialog.inquiry-dialog').element.open).toBe(true)
  } finally {
    page.unmount()
  }
})
