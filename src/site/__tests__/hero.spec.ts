import { describe, expect, it } from 'vitest'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { portalHeroPreload, portalHeroSlides } from '../hero'

const repoRoot = join(__dirname, '..', '..', '..')

describe('portalHero', () => {
  it('ships every slide asset with a full srcset and sizes', () => {
    expect(portalHeroSlides.length).toBeGreaterThanOrEqual(2)
    for (const slide of portalHeroSlides) {
      expect(slide.sizes).toBe('100vw')
      expect(slide.srcset.split(', ')).toHaveLength(3)
      for (const url of [slide.src, ...slide.srcset.split(', ').map((entry) => entry.split(' ')[0]!)]) {
        expect(existsSync(join(repoRoot, 'public', url.slice(1))), `缺少 ${url}`).toBe(true)
      }
    }
  })

  it('preloads only the first slide so the hero does not fetch every frame at once', () => {
    expect(portalHeroPreload).toBe(portalHeroSlides[0])
  })
})
