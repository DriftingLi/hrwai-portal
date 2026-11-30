import { describe, expect, it } from 'vitest'
import { featuredCategoryKeys } from '~/api/featured'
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
})
