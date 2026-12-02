import { describe, expect, it } from 'vitest'
import { featuredCategoryKeys } from '~/api/featured'
import { equipment, equipmentCategories, equipmentCategoryKeys } from '~/config/equipment'
import { STATIC_URLS } from '../staticUrls'

describe('sitemap 静态路由', () => {
  it('收录官网展示的四个分类归档页', () => {
    const locs = STATIC_URLS.map((u) => u.loc)
    for (const key of featuredCategoryKeys) {
      expect(locs).toContain(`/news/${key}`)
    }
    expect(locs).not.toContain('/news/exam')
    expect(locs).not.toContain('/news/notice')
  })

  it('收录三个语言的主页与内容精选总览', () => {
    const locs = STATIC_URLS.map((u) => u.loc)
    expect(locs).toEqual(expect.arrayContaining(['/zh', '/en', '/ru', '/news', '/en/news', '/ru/news']))
    expect(locs).not.toContain('/')
  })

  it('收录三个语言的全部设备类别，每个类别封面来自该类别的设备', () => {
    const locs = STATIC_URLS.map((url) => url.loc)
    expect(equipmentCategoryKeys).toHaveLength(13)
    expect(new Set(equipment.map((item) => item.id)).size).toBe(57)
    for (const key of equipmentCategoryKeys) {
      // 分类已补到 3~6 款；至少 3 款，且不再是一家独大
      const count = equipment.filter((item) => item.category === key).length
      expect(count).toBeGreaterThanOrEqual(3)
      expect(equipment.find((item) => item.id === equipmentCategories[key].cover)?.category).toBe(key)
      expect(locs).toEqual(expect.arrayContaining([
        '/products/' + key, '/en/products/' + key, '/ru/products/' + key
      ]))
    }
  })
})
