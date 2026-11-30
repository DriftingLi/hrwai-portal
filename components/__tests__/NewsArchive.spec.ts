// @vitest-environment nuxt
// 回归：分类/最新-热点/翻页切换后必须重新取数。
// useAsyncData 的 key 必须是 getter —— 静态字符串 key 在客户端路由变化时不触发重新取数，
// 页面会一直显示首次请求（sort=latest&page=1）的结果。
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { useRouter } from '#imports'

const apiMock = vi.hoisted(() => ({ getPublicList: vi.fn() }))

vi.mock('~/composables/useFeaturedApi', () => ({
  useFeaturedApi: () => apiMock
}))

function item(id: number) {
  return {
    content_id: id,
    title: `文章${id}`,
    summary: '',
    cover_image: '',
    category: 'company',
    category_label: '公司动态',
    source: '',
    status: 1,
    view_count: id,
    sort_order: 0,
    created_at: '',
    updated_at: ''
  }
}

const mounted: any[] = []

describe('NewsArchive 客户端 query / prop 变化', () => {
  beforeEach(() => {
    apiMock.getPublicList.mockReset()
    apiMock.getPublicList.mockImplementation((params: any) =>
      Promise.resolve({ items: [item(params.page ?? 1)], page: params.page ?? 1, pages: 3, total: 30 })
    )
  })

  afterEach(() => {
    mounted.splice(0).forEach((w) => w.unmount())
  })

  async function mountArchive(route: string, props: any = {}) {
    const NewsArchive = (await import('~/components/NewsArchive.vue')).default
    const w = await mountSuspended(NewsArchive, { route, props })
    mounted.push(w)
    return w
  }

  it('切到 ?sort=hot 后重新取数并带上 sort=hot', async () => {
    await mountArchive('/news')
    const router = useRouter()
    await router.push('/news?sort=hot')
    await new Promise((r) => setTimeout(r, 100))
    expect(apiMock.getPublicList).toHaveBeenCalledWith(expect.objectContaining({ sort: 'hot' }))
  })

  it('翻页 ?page=2 后重新取数并带上 page=2', async () => {
    await mountArchive('/news')
    const router = useRouter()
    await router.push('/news?page=2')
    await new Promise((r) => setTimeout(r, 100))
    expect(apiMock.getPublicList).toHaveBeenCalledWith(expect.objectContaining({ page: 2 }))
  })

  it('category prop 变化后重新取数并带上新分类', async () => {
    const w = await mountArchive('/news/company', { category: 'company' })
    await w.setProps({ category: 'industry' })
    await new Promise((r) => setTimeout(r, 100))
    expect(apiMock.getPublicList).toHaveBeenCalledWith(expect.objectContaining({ category: 'industry' }))
  })

  it('中文归档移除考情和公告入口及列表标签', async () => {
    apiMock.getPublicList.mockResolvedValueOnce({
      items: [{ ...item(21), category: 'exam', category_label: '考情' }],
      page: 1,
      pages: 1,
      total: 1
    })
    const w = await mountArchive('/news')
    expect(w.findAll('.news-tabs a').map((link) => link.text())).toEqual([
      '全部', '公司动态', '行业新闻', '产品资讯', '政策法规'
    ])
    expect(w.get('.news-card__link').attributes('href')).toBe('/content/21')
    expect(w.get('.news-card').text()).not.toContain('考情')
  })

  it('英文列表、排序与翻页使用英文分区及英文路由', async () => {
    apiMock.getPublicList.mockResolvedValueOnce({
      items: [{ ...item(45), language: 'en', category: 'industry', category_label: 'Industry News', title: 'English news' }],
      page: 2,
      pages: 3,
      total: 30
    })
    const w = await mountArchive('/en/news?page=2&sort=hot')
    expect(apiMock.getPublicList).toHaveBeenCalledWith(expect.objectContaining({
      language: 'en', page: 2, sort: 'hot'
    }))
    expect(apiMock.getPublicList.mock.calls[0]?.[0]).not.toHaveProperty('category')
    expect(w.find('.news-tabs').exists()).toBe(false)
    expect(w.get('.news-card__link').attributes('href')).toBe('/en/content/45')
    expect(w.get('.news-card').text()).toContain('Industry News')
    expect(w.get('.news-pagination a[aria-label="Page 3"]').attributes('href')).toBe('/en/news?sort=hot&page=3')
  })

  it('uses the Russian feed and localizes article and pagination links', async () => {
    apiMock.getPublicList.mockResolvedValueOnce({
      items: [{ ...item(72), language: 'ru', category_label: 'Новости компании', title: 'Тестовая статья' }],
      page: 1,
      pages: 2,
      total: 10
    })
    const w = await mountArchive('/ru/news')
    expect(apiMock.getPublicList).toHaveBeenCalledWith({ page: 1, page_size: 9, language: 'ru', sort: 'latest' })
    expect(w.get('.news-card__link').attributes('href')).toBe('/ru/content/72')
    expect(w.get('.news-card').text()).toContain('Новости компании')
    expect(w.get('.news-pagination a[aria-label="Страница 2"]').attributes('href')).toBe('/ru/news?page=2')
  })
})
