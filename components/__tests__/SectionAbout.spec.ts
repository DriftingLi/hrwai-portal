// @vitest-environment nuxt
import { describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import SectionAbout from '~/components/home/SectionAbout.vue'
import { aboutImage, aboutMobileImage } from '~/config/homeImages'

describe('SectionAbout', () => {
  it('art-directs phones to generated variants while keeping the lazy, localized desktop image', async () => {
    const section = await mountSuspended(SectionAbout, { route: '/zh' })
    try {
      const source = section.get('figure picture source')
      expect(source.attributes('media')).toBe('(max-width: 900px)')
      expect(source.attributes('srcset')).toBe(aboutMobileImage.srcset)
      expect(source.attributes('sizes')).toBe(aboutMobileImage.sizes)
      expect(aboutMobileImage.srcset).not.toContain(aboutImage.src)
      const img = section.get('figure img')
      expect(img.attributes('src')).toBe(aboutImage.src)
      expect(img.attributes('srcset')).toBe(aboutImage.srcset)
      expect(img.attributes('sizes')).toBe(aboutImage.sizes)
      expect(img.attributes('width')).toBe('1600')
      expect(img.attributes('height')).toBe('1066')
      expect(img.attributes('loading')).toBe('lazy')
      expect(img.attributes('decoding')).toBe('async')
      expect(img.attributes('alt')).toBe('中新国际联合研究院大楼')
      expect(img.attributes('fetchpriority')).toBeUndefined()
    } finally {
      section.unmount()
    }
  })
})
