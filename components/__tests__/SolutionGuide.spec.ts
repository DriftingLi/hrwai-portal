// @vitest-environment nuxt
import { useRuntimeConfig } from '#imports'
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { expect, it } from 'vitest'
import SolutionGuide from '~/components/SolutionGuide.vue'

it('shows a mixed selection, filters models by task and links to localised details', async () => {
  const page = await mountSuspended(SolutionGuide, { props: { slug: 'mining', locale: 'en' } })
  try {
    const links = () => page.findAll('.model-image').map(link => link.attributes('href'))
    const initial = links()
    expect(initial).toHaveLength(6)
    const buttons = page.findAll('.filters button')
    const haulage = buttons.find(button => button.text() === 'Haulage')!
    await haulage.trigger('click')
    expect(haulage.attributes('aria-pressed')).toBe('true')
    expect(links()).toEqual(['/en/product/nte240', '/en/product/nte200', '/en/product/tr100e'])
    await buttons[0]!.trigger('click')
    expect(links()).toEqual(initial)
  } finally {
    page.unmount()
  }
})

it('matches road equipment to each construction stage and excludes unrelated products', async () => {
  const config = useRuntimeConfig()
  const previous = config.public.productCatalog
  config.public.productCatalog = true
  const ids = ['sy215c-s', '717gf', 'prd-000347', 'prd-000359', 'prd-000352', 'prd-000351',
    'prd-000357', 'prd-000348', 'prd-000358', 'prd-000355', 'prd-000361']
  const unregister = registerEndpoint('/api/portal/products', () => ({ data: ids.map(id => ({
    id, name: { zh: id, en: id, ru: id }, image: '/sample.webp', model: id,
  })) }))
  try {
    const page = await mountSuspended(SolutionGuide, { props: { slug: 'roads', locale: 'zh' } })
    try {
      const buttons = page.findAll('.filters button')
      expect(buttons).toHaveLength(8)
      const stages = [[0], [1], [2], [3, 4], [5, 6, 7], [8], [9]]
      for (const [index, products] of stages.entries()) {
        await buttons[index + 1]!.trigger('click')
        expect(page.get('.stage-note').text()).toBeTruthy()
        expect(page.findAll('.model-image').map(a => a.attributes('href')))
          .toEqual(products.map(i => '/product/' + ids[i]))
      }
      await buttons[0]!.trigger('click')
      expect(page.find('.stage-note').exists()).toBe(false)
    } finally {
      page.unmount()
    }
  } finally {
    unregister()
    config.public.productCatalog = previous
  }
})
