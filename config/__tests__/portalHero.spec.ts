import { describe, expect, it } from 'vitest'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { portalHeroImage, portalHeroPreload, portalHeroSlides } from '../portalHero'

const repoRoot = join(__dirname, '..', '..')

describe('portalHero', () => {
  it('keeps the legacy hero image export for existing consumers', () => {
    expect(portalHeroImage).toBe('/images/equipment-hero-1280.webp')
    expect(existsSync(join(repoRoot, 'public', portalHeroImage.slice(1)))).toBe(true)
  })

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
