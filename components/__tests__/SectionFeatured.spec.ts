// @vitest-environment nuxt
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { afterEach, describe, expect, it, vi } from 'vitest'
import SectionFeatured from '~/components/home/SectionFeatured.vue'

const apiMock = vi.hoisted(() => ({ getPublicList: vi.fn() }))
vi.mock('~/composables/useFeaturedApi', () => ({ useFeaturedApi: () => apiMock }))

afterEach(() => { apiMock.getPublicList.mockReset() })

describe('homepage featured fallback', () => {
  it('renders a localized unavailable state after 504 and retries in place', async () => {
    const original = window.IntersectionObserver
    const callbacks: Array<IntersectionObserverCallback> = []
    window.IntersectionObserver = class {
      readonly root = null
      readonly rootMargin = ''
      readonly thresholds = []
      constructor(callback: IntersectionObserverCallback) { callbacks.push(callback) }
      observe() {}
      disconnect() {}
      unobserve() {}
      takeRecords() { return [] }
    } as unknown as typeof IntersectionObserver
    apiMock.getPublicList
      .mockRejectedValueOnce(Object.assign(new Error('upstream timeout'), { statusCode: 504 }))
      .mockResolvedValueOnce({ items: [], page: 1, pages: 1, total: 0 })
    const page = await mountSuspended(SectionFeatured, { route: '/zh' })
    try {
      // 卡片延迟到进入视口才取数，避免首页 SSR 被资讯接口阻塞。
      expect(apiMock.getPublicList).not.toHaveBeenCalled()
      for (const notify of callbacks) notify([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver)
      await vi.waitFor(() => expect(apiMock.getPublicList).toHaveBeenCalledTimes(1))
      await vi.waitFor(() => expect(page.get('.portal-empty[role="status"]').text()).toContain('资讯暂时无法加载。'))
      const empty = page.get('.portal-empty[role="status"]')
      expect(apiMock.getPublicList).toHaveBeenCalledTimes(1)
      const retry = empty.get('button')
      expect(retry.text()).toContain('重新加载')
      expect(retry.attributes('disabled')).toBeUndefined()
      await retry.trigger('click')
      await vi.waitFor(() => expect(apiMock.getPublicList).toHaveBeenCalledTimes(2))
      await vi.waitFor(() => expect(empty.text()).toContain('暂无已发布资讯。'))
      expect(page.find('.portal-empty button').exists()).toBe(false)
    } finally {
      page.unmount()
      window.IntersectionObserver = original
    }
  })
})


