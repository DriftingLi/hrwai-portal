import { describe, expect, it } from 'vitest'
import { featuredCategoryKeys } from '~/api/featured'
import { equipment, equipmentCategories, equipmentCategoryKeys } from '~/config/equipment'
import { productCategories, productGroups } from '~/config/productTaxonomy'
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

  it('收录三个语言的全部设备类别，包含暂无产品的类别', () => {
    const locs = STATIC_URLS.map((url) => url.loc)
    expect(equipmentCategoryKeys).toHaveLength(18)
    expect(new Set(equipment.map((item) => item.id)).size).toBe(57)
    for (const key of equipmentCategoryKeys) {
      const products = equipment.filter((item) => item.category === key)
      const { cover } = equipmentCategories[key]
      if (cover === null) {
        expect(products).toHaveLength(0)
      } else {
        expect(products.length).toBeGreaterThanOrEqual(3)
        expect(products.some((item) => item.id === cover)).toBe(true)
      }
      expect(locs).toEqual(expect.arrayContaining([
        '/products/' + key, '/en/products/' + key, '/ru/products/' + key
      ]))
    }
  })

  it('收录四个大类，保留完整商城分类和同语言的分享路径', () => {
    expect(productGroups.map(group => group.key)).toEqual(['forklifts', 'parts-tools', 'construction', 'mining'])
    expect(productCategories.filter(category => category.mall_id)).toHaveLength(161)
    const keys = new Set(productCategories.map(category => category.key))
    expect(keys.size).toBe(productCategories.length)
    for (const category of productCategories) {
      expect(category.name && category.en && category.ru).toBeTruthy()
      if (category.parent) expect(keys.has(category.parent)).toBe(true)
    }
    for (const group of productGroups) {
      const route = '/products/group/' + group.key
      expect(STATIC_URLS.map(url => url.loc)).toEqual(expect.arrayContaining([route, '/en' + route, '/ru' + route]))
    }
  })
})
