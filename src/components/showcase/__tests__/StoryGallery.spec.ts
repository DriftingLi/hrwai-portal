// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import { expect, it } from 'vitest'
import type { Story } from '../../../content/showcase'
import StoryGallery from '../StoryGallery.vue'

function syntheticStory(): Story {
  return {
    code: 'case-900', kind: 'case', publishedAt: '', models: [],
    media: { 'img-1': { video: false, duration: 0, focus: 50 }, 'img-2': { video: false, duration: 0, focus: 50 } },
    data: {
      slug: 'demo', type: 'delivery', cover: 'img-1', banner: 'img-1', country: '', quantity: '', date: '',
      gallery: ['img-1', 'img-2'], categories: [], industries: [], related: [], blocks: [],
      languages: { zh: { title: '现场相册', summary: '简介', description: '简介', seo: '', overrides: {}, blocks: {} } },
    },
  } as unknown as Story
}

it('renders a grid gallery and opens the shared image viewer with HD media urls', async () => {
  const story = syntheticStory()
  const page = mount(StoryGallery, { props: { story, ids: ['img-1', 'img-2'], grid: true, locale: 'zh', bases: {} }, attachTo: document.body })
  try {
    const pictures = page.findAll('.pictures button')
    expect(pictures).toHaveLength(2)
    expect(page.get('.pictures img').attributes('src')).toContain('/api/portal/media/img-1/detail.jpg')
    await pictures[0]!.trigger('click')
    await nextTick()
    const viewer = page.get<HTMLDialogElement>('dialog.product-viewer')
    expect(viewer.element.open).toBe(true)
    expect(viewer.get('.viewer-image').attributes('src')).toContain('/api/portal/media/img-1/hd.jpg')
    await viewer.get('.viewer-close').trigger('click')
    expect(viewer.element.open).toBe(false)
  } finally {
    page.unmount()
  }
})

it('shows a retry control when a story photo fails and opens the viewer from the main photo', async () => {
  const story = syntheticStory()
  const bases = { apiBase: 'https://api.example.com', mediaBase: '' }
  const page = mount(StoryGallery, { props: { story, ids: ['img-1', 'img-2'], locale: 'en', bases }, attachTo: document.body })
  try {
    expect(page.findAll('.strip button')).toHaveLength(2)
    const mainImage = page.get('.main img')
    expect(mainImage.attributes('src')).toBe('https://api.example.com/api/portal/media/img-1/detail.jpg')
    await mainImage.trigger('error')
    expect(page.get('.main .retry-photo').text()).toBe('Retry')
    await page.get('.main .retry-photo').trigger('click')
    expect(page.find('.main img').exists()).toBe(true)
    await page.get('.main').trigger('click')
    await nextTick()
    expect(page.get<HTMLDialogElement>('dialog.product-viewer').element.open).toBe(true)
  } finally {
    page.unmount()
  }
})
