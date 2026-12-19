// @vitest-environment nuxt
import { mountSuspended } from '@nuxt/test-utils/runtime'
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
