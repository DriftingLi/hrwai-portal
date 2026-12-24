// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest'
import { mount, type VueWrapper } from '@vue/test-utils'
import HeroSlider from '../HeroSlider.vue'
import HomeHero from '../HomeHero.vue'
import { portalHeroSlides } from '../../../site/hero'

let wrapper: VueWrapper | undefined
afterEach(() => { wrapper?.unmount(); wrapper = undefined })

describe('HeroSlider', () => {
  it('keeps the headline, description, alt text and primary action in sync in every locale', async () => {
    for (const lang of ['zh', 'en', 'ru'] as const) {
      const hero = mount(HomeHero, { props: { locale: lang } })
      try {
        for (const [index, slide] of portalHeroSlides.entries()) {
          await hero.findAll('.hero-slider__dot')[index]!.trigger('click')
          const [title, description, alt] = slide[lang]
          const prefix = lang === 'zh' ? '' : '/' + lang
          const path = slide.key === 'roads' ? '/solutions/roads' : '/products'
          expect(hero.get('.hero-actions a').attributes('href')).toBe(prefix + path)
          expect(hero.get('h1').text()).toBe(title)
          expect(hero.get('.hero-description').text()).toBe(description)
          expect(hero.get('img.is-active').attributes('alt')).toBe(alt)
        }
      } finally {
        hero.unmount()
      }
    }
  })

  it('marks only the active frame as current and keeps the others inert', () => {
    wrapper = mount(HeroSlider, { props: { slides: portalHeroSlides, alts: ['甲', '乙'], locale: 'zh' } })
    const frames = wrapper.findAll('.hero-slider__frame')
    expect(frames).toHaveLength(portalHeroSlides.length)
    expect(frames[0]!.classes()).toContain('is-active')
    expect(frames[0]!.attributes('inert')).toBeUndefined()
    expect(frames[1]!.attributes('inert')).toBeDefined()
    expect(frames[0]!.attributes('fetchpriority')).toBe('high')
    expect(wrapper.get('source').attributes('srcset')).toContain('.avif')
    expect(frames[1]!.attributes('src')).toBeUndefined()
    expect(frames[1]!.attributes('srcset')).toBeUndefined()
    expect(frames[1]!.attributes('loading')).toBe('lazy')
    expect(frames[1]!.attributes('fetchpriority')).toBe('low')
  })

  it('advances to the next frame on the next control and wraps around', async () => {
    wrapper = mount(HeroSlider, { props: { slides: portalHeroSlides, alts: ['甲', '乙'], locale: 'zh' } })
    const arrows = wrapper.findAll('.hero-slider__arrow')
    await arrows[1]!.trigger('click')
    expect(wrapper.findAll('.hero-slider__frame')[1]!.classes()).toContain('is-active')
    for (let i = 1; i < portalHeroSlides.length; i++) await arrows[1]!.trigger('click')
    expect(wrapper.findAll('.hero-slider__frame')[0]!.classes()).toContain('is-active')
    await arrows[0]!.trigger('click')
    expect(wrapper.findAll('.hero-slider__frame')[portalHeroSlides.length - 1]!.classes()).toContain('is-active')
  })

  it('keeps inert/aria-current in sync when a dot selects a frame and exposes localized labels', async () => {
    wrapper = mount(HeroSlider, { props: { slides: portalHeroSlides, alts: ['甲', '乙'], locale: 'zh' } })
    expect(wrapper.attributes('aria-roledescription')).toBe('轮播')
    const dots = wrapper.findAll('.hero-slider__dot')
    await dots[1]!.trigger('click')
    const frames = wrapper.findAll('.hero-slider__frame')
    expect(frames[1]!.classes()).toContain('is-active')
    expect(frames[0]!.attributes('inert')).toBeDefined()
    expect(frames[1]!.attributes('inert')).toBeUndefined()
    expect(dots[1]!.attributes('aria-current')).toBe('true')
    for (const arrow of wrapper.findAll('.hero-slider__arrow')) expect(arrow.attributes('aria-label')).toBeTruthy()
    for (const dot of dots) expect(dot.attributes('aria-label')).toBeTruthy()
    wrapper.unmount()
    wrapper = mount(HeroSlider, { props: { slides: portalHeroSlides, alts: ['a', 'b'], locale: 'en' } })
    expect(wrapper.attributes('aria-roledescription')).toBe('carousel')
    expect(wrapper.attributes('aria-label')).toBeTruthy()
  })

  it('supports horizontal swipes but ignores vertical scrolling', async () => {
    wrapper = mount(HeroSlider, { props: { slides: portalHeroSlides, alts: ['甲', '乙'], locale: 'zh' }, attachTo: document.body })
    expect(wrapper.find('.play-control').exists()).toBe(false)
    const swipe = async (clientX: number, clientY: number) => {
      await wrapper!.trigger('touchstart', { touches: [{ clientX: 200, clientY: 150 }] })
      await wrapper!.trigger('touchend', { changedTouches: [{ clientX, clientY }] })
    }
    await swipe(120, 300)
    expect(wrapper.get('.is-active').attributes('alt')).toBe('甲')
    await swipe(60, 155)
    expect(wrapper.get('.is-active').attributes('alt')).toBe('乙')
  })
})