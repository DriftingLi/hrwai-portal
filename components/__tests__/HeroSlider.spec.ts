// @vitest-environment nuxt
import { describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import HeroSlider from '~/components/home/HeroSlider.vue'
import SiteHero from '~/components/home/SiteHero.vue'
import { portalHeroSlides } from '~/config/portalHero'

describe('HeroSlider', () => {
  it('keeps the headline, description and image in sync in every locale', async () => {
    for (const lang of ['zh', 'en', 'ru'] as const) {
      const hero = await mountSuspended(SiteHero, { route: '/' + lang })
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
  it('marks only the active frame as current and keeps the others inert', async () => {
    const slider = await mountSuspended(HeroSlider, {
      props: { slides: portalHeroSlides, alts: ['甲', '乙'] }
    })
    const frames = slider.findAll('.hero-slider__frame')
    expect(frames).toHaveLength(portalHeroSlides.length)
    expect(frames[0]!.classes()).toContain('is-active')
    // Vue 把布尔属性渲染成空串，这里只断言「有 / 没有」。
    expect(frames[0]!.attributes('inert')).toBeUndefined()
    expect(frames[1]!.attributes('inert')).toBeDefined()
    expect(frames[0]!.attributes('fetchpriority')).toBe('high')
    expect(slider.get('source').attributes('srcset')).toContain('.avif')
    expect(frames[1]!.attributes('src')).toBeUndefined()
    expect(frames[1]!.attributes('srcset')).toBeUndefined()
    expect(frames[1]!.attributes('loading')).toBe('lazy')
    expect(frames[1]!.attributes('fetchpriority')).toBe('low')
    slider.unmount()
  })

  it('advances to the next frame on the next control and wraps around', async () => {
    const slider = await mountSuspended(HeroSlider, {
      props: { slides: portalHeroSlides, alts: ['甲', '乙'] }
    })
    const arrows = slider.findAll('.hero-slider__arrow')
    await arrows[1]!.trigger('click')
    expect(slider.findAll('.hero-slider__frame')[1]!.classes()).toContain('is-active')
    for (let i = 1; i < portalHeroSlides.length; i++) await arrows[1]!.trigger('click')
    expect(slider.findAll('.hero-slider__frame')[0]!.classes()).toContain('is-active')
    await arrows[0]!.trigger('click')
    expect(slider.findAll('.hero-slider__frame')[portalHeroSlides.length - 1]!.classes()).toContain('is-active')
    slider.unmount()
  })

  it('keeps the inert flag in sync when a dot selects a frame', async () => {
    const slider = await mountSuspended(HeroSlider, {
      props: { slides: portalHeroSlides, alts: ['甲', '乙'] }
    })
    const dots = slider.findAll('.hero-slider__dot')
    expect(dots).toHaveLength(portalHeroSlides.length)
    await dots[1]!.trigger('click')
    const frames = slider.findAll('.hero-slider__frame')
    expect(frames[1]!.classes()).toContain('is-active')
    expect(frames[0]!.attributes('inert')).toBeDefined()
    expect(frames[1]!.attributes('inert')).toBeUndefined()
    expect(dots[1]!.attributes('aria-current')).toBe('true')
    slider.unmount()
  })

  it('exposes an accessible carousel with localized, labeled controls', async () => {
    const zh = await mountSuspended(HeroSlider, {
      props: { slides: portalHeroSlides, alts: ['甲', '乙'] }
    })
    expect(zh.attributes('aria-roledescription')).toBe('轮播')
    zh.unmount()

    const en = await mountSuspended(HeroSlider, {
      route: '/en',
      props: { slides: portalHeroSlides, alts: ['a', 'b'] }
    })
    expect(en.attributes('aria-roledescription')).toBe('carousel')
    en.unmount()

    const slider = await mountSuspended(HeroSlider, {
      props: { slides: portalHeroSlides, alts: ['甲', '乙'] }
    })
    expect(slider.attributes('aria-label')).toBeTruthy()
    for (const arrow of slider.findAll('.hero-slider__arrow')) {
      expect(arrow.attributes('aria-label')).toBeTruthy()
    }
    for (const dot of slider.findAll('.hero-slider__dot')) {
      expect(dot.attributes('aria-label')).toBeTruthy()
    }
    slider.unmount()
  })
  it('supports horizontal swipes without a pause button or hijacking scrolling', async () => {
    const slider = await mountSuspended(HeroSlider, {
      props: { slides: portalHeroSlides, alts: ['甲', '乙'] }
    })
    expect(slider.find('.play-control').exists()).toBe(false)
    const swipe = async (clientX: number, clientY: number) => {
      await slider.trigger('touchstart', { touches: [{ clientX: 200, clientY: 150 }] })
      await slider.trigger('touchend', { changedTouches: [{ clientX, clientY }] })
    }
    await swipe(120, 300)
    expect(slider.get('.is-active').attributes('alt')).toBe('甲')
    await swipe(60, 155)
    expect(slider.get('.is-active').attributes('alt')).toBe('乙')
    slider.unmount()
  })
})
