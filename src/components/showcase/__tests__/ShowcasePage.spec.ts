// @vitest-environment happy-dom
import { mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import { createPortalContext } from '../../../snapshot/runtime'
import type { Story } from '../../../content/showcase'
import PortalInquiryForm from '../../inquiry/PortalInquiryForm.vue'
import { INQUIRY_OPEN_EVENT } from '../../inquiry/events'
import ShowcasePage from '../ShowcasePage.vue'
import { caseDetailRouteView, caseIndexRouteView, solutionDetailRouteView, solutionsIndexRouteView } from '../views'

afterEach(() => {
  vi.unstubAllGlobals()
  window.history.replaceState(null, '', '/')
  document.head.querySelector('meta[name="robots"]')?.remove()
})

function fixtureContext() {
  return createPortalContext({ PORTAL_SITE_URL: 'https://www.hrwai.cn', PORTAL_SNAPSHOT_MODE: 'fixture' })
}

function mountIsland(props: unknown): VueWrapper<any> {
  return mount(ShowcasePage as any, { props: props as any, attachTo: document.body }) as any
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}

function robotsMeta(): string | null {
  return document.head.querySelector('meta[name="robots"]')?.getAttribute('content') ?? null
}

function buildSyntheticIndex(baseItems: Story[]) {
  const items = Array.from({ length: 14 }, (_, index) => {
    const source = baseItems[index % baseItems.length]!
    return { ...source, code: 'case-' + String(index + 101), data: { ...source.data, slug: 'slug-' + index } }
  })
  return items
}

it('filters and paginates the case index on the client from the static cases index', async () => {
  const ctx = await fixtureContext()
  window.history.replaceState(null, '', '/cases')
  const base = caseIndexRouteView(ctx, 'zh')
  const items = buildSyntheticIndex(base.view.caseItems ?? [])
  const fetchMock = vi.fn(async (_url: string) => jsonResponse({ items, filters: base.view.filters, industries: base.view.industries }))
  vi.stubGlobal('fetch', fetchMock)
  const page = mountIsland(base.view)
  try {
    expect(page.findAll('.case-row')).toHaveLength(3)
    expect(robotsMeta()).toBe('index,follow')
    await vi.waitFor(() => expect(page.findAll('.pages button')).toHaveLength(2))
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(String(fetchMock.mock.calls[0]![0])).toBe('/indexes/cases.json')
    expect(page.findAll('.case-row')).toHaveLength(12)
    expect(page.findAll('.case-row')[0]!.attributes('href')).toBe('/cases/slug-0')
    expect(page.get('.tools strong').text()).toBe('14 个案例')
    await page.findAll('.pages button')[1]!.trigger('click')
    await vi.waitFor(() => expect(page.findAll('.case-row')).toHaveLength(2))
    expect(window.location.search).toBe('?page=2')
    expect(robotsMeta()).toBe('noindex,follow')
    expect(page.findAll('.case-row')[0]!.attributes('href')).toBe('/cases/slug-12')
    expect(page.findAll('.pages button')[1]!.attributes('aria-pressed')).toBe('true')
    const typeRow = page.findAll('.controls .row')[0]!
    const delivery = typeRow.findAll('button').find(button => button.text() === '整机交付')!
    await delivery.trigger('click')
    await vi.waitFor(() => expect(page.findAll('.case-row')).toHaveLength(5))
    expect(window.location.search).toBe('?type=delivery')
    expect(page.findAll('.pages button')).toHaveLength(0)
    expect(page.get('.tools strong').text()).toBe('5 个案例')
    expect(page.findAll('.selected button').map(button => button.text())).toContain('整机交付 ×')
    await page.get('.selected .more').trigger('click')
    await vi.waitFor(() => expect(page.findAll('.case-row')).toHaveLength(12))
    expect(window.location.search).toBe('')
    expect(robotsMeta()).toBe('index,follow')
    expect(page.findAll('.pages button')).toHaveLength(2)
    // PopState 恢复到带 query 的历史记录及回到基础页时同步切换 robots。
    window.history.pushState(null, '', '/cases?type=delivery')
    window.dispatchEvent(new PopStateEvent('popstate'))
    await vi.waitFor(() => expect(robotsMeta()).toBe('noindex,follow'))
    window.history.replaceState(null, '', '/cases')
    window.dispatchEvent(new PopStateEvent('popstate'))
    await vi.waitFor(() => expect(robotsMeta()).toBe('index,follow'))
    await vi.waitFor(() => expect(page.findAll('.case-row')).toHaveLength(12))
  } finally {
    page.unmount()
  }
})

it('applies ?type= and ?page= from the URL after hydration and keeps a retry state on index failure', async () => {
  const ctx = await fixtureContext()
  const base = caseIndexRouteView(ctx, 'zh')
  const items = buildSyntheticIndex(base.view.caseItems ?? [])
  window.history.replaceState(null, '', '/cases?type=parts')
  const fetchMock = vi.fn(async (_url: string) => jsonResponse({ error: 'down' }, 500))
    .mockResolvedValueOnce(jsonResponse({ error: 'down' }, 503))
    .mockResolvedValueOnce(jsonResponse({ items, filters: base.view.filters, industries: base.view.industries }))
  vi.stubGlobal('fetch', fetchMock)
  const page = mountIsland(base.view)
  try {
    await vi.waitFor(() => expect(page.get('[role="alert"]').find('.portal-btn').text()).toBe('重新加载'))
    expect(page.findAll('.case-row')).toHaveLength(3)
    await page.get('[role="alert"] .portal-btn').trigger('click')
    await vi.waitFor(() => expect(page.findAll('.case-row')).toHaveLength(4))
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(page.get('.tools strong').text()).toBe('4 个案例')
    expect(page.findAll('.selected button').map(button => button.text())).toContain('配件供应 ×')
  } finally {
    page.unmount()
  }
})

it('renders case detail gallery, video playback, facts, rich blocks, related groups and inquiry', async () => {
  const ctx = await fixtureContext()
  const base = caseDetailRouteView(ctx, 'zh', 'mining-fleet')!
  const page = mountIsland(base.view)
  try {
    expect(page.find('.hero').exists()).toBe(false)
    expect(page.get('.body > h1').text()).toBe('智利露天矿车队交付')
    expect(page.find('.project .album').exists()).toBe(true)
    expect(page.get('.project aside small').text()).toBe('整机交付')
    const facts = page.findAll('.project aside dl dt').map(dt => dt.text())
    expect(facts).toEqual(['产品分类', '应用行业', '国家地区', '交付时间', '数量'])
    expect(page.findAll('.project aside dl dd').map(dd => dd.text())).toEqual(['矿用自卸车', '矿山开采', '智利', '2025-12', '6 units'])
    expect(page.findAll('.block')).toHaveLength(2)
    const strip = page.findAll('.project .strip button')
    expect(strip).toHaveLength(2)
    await strip[1]!.trigger('click')
    await page.get('.project .album .main').trigger('click')
    const video = page.get('.project .album video')
    expect(video.attributes('src')).toContain('/api/portal/media/asset-video-1/play.mp4')
    expect(video.attributes('poster')).toContain('/api/portal/media/asset-video-1/thumb.jpg')
    expect(video.attributes()).toHaveProperty('controls')
    expect(video.attributes()).toHaveProperty('autoplay')
    expect(page.get('.block .prose h2').text()).toBe('项目背景')
    expect(page.get('.block .prose .rich-description').text()).toBe('交付内容')
    expect(page.findAll('.model-card')).toHaveLength(1)
    expect(page.get('.model-card h3').text()).toBe('电传动矿用自卸车')
    const sections = page.findAll('.stories-section')
    expect(sections.map(section => section.classes())).toEqual([
      expect.arrayContaining(['stories-section', 'solution']),
      expect.arrayContaining(['stories-section', 'case']),
    ])
    expect(sections[0]!.findAll('article')).toHaveLength(1)
    expect(sections[1]!.findAll('article')).toHaveLength(1)
    const form = page.findComponent(PortalInquiryForm as any)
    expect(form.props('source')).toEqual({ source_code: 'case-001', source_type: 'case' })
    expect(form.props('subject')).toBe('')
    await page.get('.showcase > footer .portal-btn').trigger('click')
    expect(form.get<HTMLDialogElement>('dialog').element.open).toBe(true)
  } finally {
    page.unmount()
  }
})

it('renders solution detail hero, stage selector, related solutions and inquiry subject', async () => {
  const ctx = await fixtureContext()
  const base = solutionDetailRouteView(ctx, 'en', 'mining')!
  const page = mountIsland(base.view)
  try {
    expect(page.get('.hero h1').text()).toBe('Mining')
    expect(page.get('.hero small').text()).toBe('SOLUTIONS')
    expect(page.get('.guide .overview').text()).toContain('crusher')
    expect(page.findAll('.points a').map(link => link.attributes('href'))).toEqual([
      '/en/products/mining/drill-rigs', '/en/products/specialty-trucks/mining-trucks', '/en/products/excavators',
    ])
    const buttons = page.findAll('.picks .filters button')
    expect(buttons.map(button => button.text())).toEqual(['Highlights', 'Drilling', 'Haulage'])
    await buttons[2]!.trigger('click')
    expect(page.findAll('.picks .model-image').map(link => link.attributes('href'))).toEqual(['/en/product/nte240'])
    await buttons[0]!.trigger('click')
    expect(page.findAll('.picks .model-image').map(link => link.attributes('href'))).toEqual(['/en/product/zgyx-420ta-1', '/en/product/nte240'])
    const sections = page.findAll('.stories-section')
    expect(sections).toHaveLength(2)
    expect(sections[0]!.findAll('article')).toHaveLength(6)
    expect(sections[0]!.find('.stories.mosaic').exists()).toBe(true)
    expect(sections[1]!.findAll('article')).toHaveLength(1)
    const form = page.findComponent(PortalInquiryForm as any)
    expect(form.props('subject')).toBe('Mining')
    expect(form.props('source')).toBeUndefined()
    await page.get('.hero .portal-btn').trigger('click')
    expect(form.get<HTMLDialogElement>('dialog').element.open).toBe(true)
    expect((form.get('textarea').element as HTMLTextAreaElement).value).toBe('Mining — ')
  } finally {
    page.unmount()
  }
})

it('filters the solution index by ?industry= on the client and resets the query', async () => {
  const ctx = await fixtureContext()
  window.history.replaceState(null, '', '/en/solutions?industry=mining')
  const base = solutionsIndexRouteView(ctx, 'en')
  const page = mountIsland(base.view)
  try {
    expect(base.view.solutionItems).toHaveLength(8)
    await vi.waitFor(() => expect(page.findAll('.mosaic article')).toHaveLength(1))
    expect(robotsMeta()).toBe('noindex,follow')
    expect(page.get('.mosaic article h3').text()).toContain('Mining')
    expect(page.get('.mosaic article h3 a').attributes('href')).toBe('/en/solutions/mining')
    await page.get('.intro a').trigger('click')
    await vi.waitFor(() => expect(page.findAll('.mosaic article')).toHaveLength(8))
    expect(window.location.pathname + window.location.search).toBe('/en/solutions')
    expect(robotsMeta()).toBe('index,follow')
    window.history.pushState(null, '', '/en/solutions?industry=mining')
    window.dispatchEvent(new PopStateEvent('popstate'))
    await vi.waitFor(() => expect(robotsMeta()).toBe('noindex,follow'))
    window.history.replaceState(null, '', '/en/solutions')
    window.dispatchEvent(new PopStateEvent('popstate'))
    await vi.waitFor(() => expect(robotsMeta()).toBe('index,follow'))
    await vi.waitFor(() => expect(page.findAll('.mosaic article')).toHaveLength(8))
  } finally {
    page.unmount()
  }
})

it('opens its inquiry dialog when the shell dispatches portal:open-inquiry', async () => {
  const ctx = await fixtureContext()
  const base = solutionsIndexRouteView(ctx, 'zh')
  const page = mountIsland(base.view)
  try {
    const form = page.findComponent(PortalInquiryForm as any)
    const dialog = form.get<HTMLDialogElement>('dialog').element
    expect(dialog.open).toBe(false)
    window.dispatchEvent(new CustomEvent(INQUIRY_OPEN_EVENT))
    await nextTick()
    expect(dialog.open).toBe(true)
  } finally {
    page.unmount()
  }
})
