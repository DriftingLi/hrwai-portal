// @vitest-environment nuxt
// 回归：案例目录的数据请求失败时保留目录骨架，并允许访客重新加载；详情页仍应走错误页。
import { afterEach, expect, it, vi } from 'vitest'
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { createError } from 'h3'
import ShowcasePage from '~/components/ShowcasePage.vue'
import type { Stories } from '~/utils/showcase'

const unregisterEndpoints: (() => void)[] = []
const mounted: Awaited<ReturnType<typeof mountSuspended>>[] = []

afterEach(() => {
  mounted.splice(0).forEach(page => page.unmount())
  unregisterEndpoints.splice(0).forEach(unregister => unregister())
})

const catalogue: Stories = {
  total: 1,
  filters: {},
  industries: [],
  items: [{
    code: 'case-retry',
    kind: 'case',
    publishedAt: '2026-01-01T00:00:00Z',
    models: [],
    media: {},
    data: {
      slug: 'retry-case',
      type: 'delivery',
      cover: 'photo.jpg',
      banner: '',
      country: 'CN',
      quantity: '1',
      date: '',
      gallery: [],
      categories: [],
      industries: [],
      related: [],
      languages: { zh: {
        title: '重试后恢复的案例',
        summary: '已恢复的客户案例。',
        description: '',
        seo: '',
        overrides: {},
        blocks: {},
      } },
    },
  }],
}

it('keeps the case catalogue hero and recovers through its retry button after a timeout', async () => {
  let recovered = false
  let calls = 0
  unregisterEndpoints.push(registerEndpoint('/api/portal/cases', () => {
    calls += 1
    if (!recovered) throw createError({ statusCode: 504, statusMessage: '上游响应超时' })
    return { data: catalogue }
  }))
  const page = await mountSuspended(ShowcasePage, { route: '/cases', props: { kind: 'case' } })
  mounted.push(page)
  await vi.waitFor(() => expect(page.find('[role="alert"]').exists()).toBe(true))
  expect(page.get('.hero h1').text()).toBe('客户案例')
  expect(page.get('.hero p').text()).toBe('项目现场与交付记录')
  expect(page.get('[role="alert"]').text()).toContain('案例暂时无法加载。')
  expect(page.get('[role="alert"] button').text()).toBe('重新加载')
  expect(page.find('.stories').exists()).toBe(false)
  expect(page.text()).not.toContain('暂无匹配内容')
  const attemptsBeforeRetry = calls
  expect(attemptsBeforeRetry).toBeGreaterThan(0)
  recovered = true
  await page.get('[role="alert"] button').trigger('click')
  await vi.waitFor(() => expect(page.get('.case-list').text()).toContain('重试后恢复的案例'))
  expect(calls).toBe(attemptsBeforeRetry + 1)
  expect(page.find('[role="alert"]').exists()).toBe(false)
})

it.each([
  ['/en/cases', 'Customer Cases', 'Cases are temporarily unavailable.', 'Retry', 502],
  ['/ru/cases', 'Наши проекты', 'Проекты временно недоступны.', 'Повторить', 504],
] as const)('degrades to a localized catalogue fallback on %s: %s / %s / %s (%i)', async (route, heading, message, retry, status) => {
  unregisterEndpoints.push(registerEndpoint('/api/portal/cases', () => {
    throw createError({ statusCode: status, statusMessage: 'upstream unavailable' })
  }))
  const page = await mountSuspended(ShowcasePage, { route, props: { kind: 'case' } })
  mounted.push(page)
  await vi.waitFor(() => expect(page.find('[role="alert"]').exists()).toBe(true))
  expect(page.get('.hero h1').text()).toBe(heading)
  expect(page.get('[role="alert"]').text()).toContain(message)
  expect(page.get('[role="alert"] button').text()).toBe(retry)
  expect(page.find('.stories').exists()).toBe(false)
})

it('still rejects the detail page when its upstream times out', async () => {
  unregisterEndpoints.push(registerEndpoint('/api/portal/cases/retry-case', () => {
    throw createError({ statusCode: 504, statusMessage: '上游响应超时' })
  }))
  await expect(mountSuspended(ShowcasePage, { route: '/cases/retry-case', props: { kind: 'case' } })).rejects.toThrow()
})
