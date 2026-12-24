// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest'
import { mount, type VueWrapper } from '@vue/test-utils'
import FeaturedCarousel from '../FeaturedCarousel.vue'

const items = [
  { content_id: 101, title: '公司动态一', summary: '摘要一', cover_image: '/images/hero-roads-800.webp', category: 'company', category_label: '公司动态', language: 'zh' as const, source: '官网', status: 1, view_count: 12, sort_order: 0, created_at: '', updated_at: '', published_at: '2026-01-10T08:00:00Z' },
  { content_id: 102, title: '行业新闻', summary: '摘要二', cover_image: '', category: 'industry', category_label: '行业新闻', language: 'zh' as const, source: '官网', status: 1, view_count: 50, sort_order: 0, created_at: '', updated_at: '', published_at: '2026-01-09T08:00:00Z' },
  { content_id: 105, title: '考情内容', summary: '', cover_image: '', category: 'exam', category_label: '考情', language: 'zh' as const, source: '官网', status: 1, view_count: 1, sort_order: 0, created_at: '', updated_at: '', published_at: null }
]
let wrapper: VueWrapper | undefined
afterEach(() => { wrapper?.unmount(); wrapper = undefined })

describe('FeaturedCarousel', () => {
  it('renders every item as a static article link with localized category labels', () => {
    wrapper = mount(FeaturedCarousel, { props: { locale: 'zh', items }, attachTo: document.body })
    const slides = wrapper.findAll('.featured-slide')
    expect(slides).toHaveLength(3)
    expect(slides[0]!.find('.slide-link').attributes('href')).toBe('/content/101')
    expect(slides[0]!.text()).toContain('公司动态')
    expect(slides[0]!.text()).toContain('2026-01-10')
    expect(slides[0]!.get('img').attributes('src')).toBe('/images/hero-roads-800.webp')
    expect(slides[2]!.find('.slide-meta span').exists()).toBe(false)
    expect(wrapper.get('.carousel-controls > span').text()).toBe('1 / 3')
    expect(slides[0]!.attributes('inert')).toBeUndefined()
    expect(slides[1]!.attributes('inert')).toBeDefined()
  })

  it('moves between slides with the next/previous controls and wraps around', async () => {
    wrapper = mount(FeaturedCarousel, { props: { locale: 'en', items }, attachTo: document.body })
    const track = wrapper.get('.featured-track').element as HTMLElement
    Object.defineProperty(track, 'clientWidth', { value: 600, configurable: true })
    track.scrollTo = ((options: ScrollToOptions) => { track.scrollLeft = Number(options.left) || 0 }) as typeof track.scrollTo
    const buttons = wrapper.findAll('.carousel-controls button')
    const prev = buttons[0]!
    const next = buttons[buttons.length - 1]!
    await next.trigger('click')
    expect(wrapper.get('.carousel-controls > span').text()).toBe('2 / 3')
    expect(wrapper.findAll('.featured-slide')[1]!.attributes('inert')).toBeUndefined()
    await prev.trigger('click')
    await prev.trigger('click')
    expect(wrapper.get('.carousel-controls > span').text()).toBe('3 / 3')
  })
})