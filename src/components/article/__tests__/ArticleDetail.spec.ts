// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { createSSRApp, nextTick } from 'vue'
import { renderToString } from 'vue/server-renderer'
import ArticleDetail from '../ArticleDetail.vue'
import type { FeaturedDetailView } from '../../../snapshot/derive'

function summary(id: number, title: string) {
  return {
    content_id: id, title, summary: '摘要 ' + id, cover_image: '/images/hero-roads-800.webp', category: 'company',
    category_label: '公司动态', language: 'zh' as const, source: '官网', status: 1, view_count: 5, sort_order: 0,
    created_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-01T00:00:00Z', published_at: '2026-01-02T08:00:00Z'
  }
}

function makeArticle(overrides: Partial<FeaturedDetailView> = {}): FeaturedDetailView {
  return {
    ...summary(101, '公司动态一'),
    view_count: 12,
    content: '## 项目进展\n\n正文',
    content_type: 'markdown',
    docx_url: '',
    related: [summary(104, '相关政策解读')],
    prev: null,
    next: summary(102, '行业新闻'),
    canonicalPath: '/content/101',
    renderedContent: '<h2 id="项目进展">项目进展</h2><p>正文 <img src="/images/demo.webp" alt="现场"></p><h2 id="下一步">下一步</h2>',
    toc: [{ id: '项目进展', text: '项目进展', depth: 2 }, { id: '下一步', text: '下一步', depth: 2 }],
    docxUrl: undefined,
    ...overrides
  } as FeaturedDetailView
}

const fetchMock = vi.fn()
const writeText = vi.fn()
let wrapper: VueWrapper | undefined

function mountArticle(article = makeArticle(), isDocx = false) {
  wrapper = mount(ArticleDetail, {
    props: { locale: 'zh', article, isDocx, categoryLabel: '公司动态' },
    attachTo: document.body
  })
  return wrapper
}

beforeEach(() => {
  fetchMock.mockReset()
  fetchMock.mockResolvedValue({ ok: true, status: 200, json: async () => ({ code: 200, message: '', data: { content_id: 101, view_count: 13 } }) })
  vi.stubGlobal('fetch', fetchMock)
  writeText.mockReset()
  writeText.mockResolvedValue(undefined)
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
  localStorage.clear()
  window.history.replaceState(null, '', '/content/101')
})
afterEach(() => {
  wrapper?.unmount(); wrapper = undefined
  document.body.innerHTML = ''
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('ArticleDetail', () => {
  it('renders build-time markdown, TOC, prev/next and related links statically', () => {
    const w = mountArticle()
    expect(w.get('h1.article-title').text()).toBe('公司动态一')
    expect(w.get('.article-tag').text()).toBe('公司动态')
    expect(w.get('.article-meta').text()).toContain('来源： 官网')
    expect(w.get('.article-meta').text()).toContain('2026-01-02')
    expect(w.get('.article-meta').text()).toContain('阅读 12')
    expect(w.get('.markdown-body').html()).toContain('id="项目进展"')
    expect(w.findAll('.toc-desktop .toc-link').map(link => link.attributes('href'))).toEqual(['#项目进展', '#下一步'])
    expect(w.findAll('.toc-list--mobile .toc-link').map(link => link.text())).toEqual(['项目进展', '下一步'])
    expect(w.get('.related-item').attributes('href')).toBe('/content/104')
    expect(w.get('.nav-next .nav-link').attributes('href')).toBe('/content/102')
    expect(w.get('.nav-next .nav-title').text()).toBe('行业新闻')
    expect(w.get('.nav-prev .nav-empty').text()).toContain('没有更新的文章了')
    expect(w.get('.reading-theme-button').attributes('aria-pressed')).toBe('false')
    expect(w.find('.reading-dark').exists()).toBe(false)
  })

  it('posts the reading count only after mount and shows the latest count', async () => {
    const w = mountArticle()
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock).toHaveBeenCalledWith('/api/featured-content/101/view', { method: 'POST' })
    await flushPromises()
    expect(w.get('.article-meta').text()).toContain('阅读 13')
  })

  it('keeps the snapshot count when the reading-count request fails', async () => {
    fetchMock.mockRejectedValueOnce(new Error('offline'))
    const w = mountArticle()
    await flushPromises()
    expect(w.get('.article-meta').text()).toContain('阅读 12')
  })

  it('toggles and persists the dark reading theme', async () => {
    const w = mountArticle()
    const button = w.get('.reading-theme-button')
    await button.trigger('click')
    expect(w.get('.content-detail-page').classes()).toContain('reading-dark')
    expect(button.attributes('aria-pressed')).toBe('true')
    expect(localStorage.getItem('portal-reading-theme')).toBe('dark')
    w.unmount(); wrapper = undefined
    const restored = mountArticle()
    await nextTick()
    expect(restored.get('.content-detail-page').classes()).toContain('reading-dark')
    await restored.get('.reading-theme-button').trigger('click')
    expect(restored.get('.content-detail-page').classes()).not.toContain('reading-dark')
    expect(localStorage.getItem('portal-reading-theme')).toBe('light')
  })

  it('copies the current URL and reports the copied state', async () => {
    const w = mountArticle()
    const button = w.get('.share-btn')
    await button.trigger('click')
    await flushPromises()
    expect(writeText).toHaveBeenCalledWith(window.location.href)
    expect(button.text()).toContain('已复制')
    expect(button.classes()).toContain('copied')
  })

  it('updates the reading progress bar from the article scroll position', async () => {
    Object.defineProperty(window, 'innerHeight', { value: 800, configurable: true, writable: true })
    const w = mountArticle()
    const layout = w.get('.article-layout').element as HTMLElement
    layout.getBoundingClientRect = () => ({ top: -100, height: 1200, bottom: 1100, left: 0, right: 0, width: 1000, x: 0, y: -100, toJSON() {} }) as DOMRect
    window.dispatchEvent(new Event('scroll'))
    await nextTick()
    expect((w.get('.reading-progress-bar').element as HTMLElement).style.transform).toBe('scaleX(0.25)')
  })

  it('opens article images in an accessible lightbox and closes them with Escape', async () => {
    const w = mountArticle()
    const image = w.get('.markdown-body img').element as HTMLImageElement
    image.focus()
    await w.get('.markdown-body img').trigger('click')
    await nextTick()
    const mask = document.querySelector('.lightbox-mask') as HTMLElement
    expect(mask).toBeTruthy()
    expect(mask.getAttribute('role')).toBe('dialog')
    expect(mask.getAttribute('aria-modal')).toBe('true')
    expect((mask.querySelector('.lb-img') as HTMLImageElement).getAttribute('src')).toBe('/images/demo.webp')
    expect(document.activeElement).toBe(mask.querySelector('.lb-close'))
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await nextTick(); await nextTick()
    expect(document.querySelector('.lightbox-mask')).toBeFalsy()
    expect(document.activeElement).toBe(image)
  })

  it.each([{ isDocx: false }, { isDocx: true }])('hydrates SSR HTML without hydration warnings (isDocx=$isDocx)', async ({ isDocx }) => {
    fetchMock.mockResolvedValue({ ok: false, status: 503, json: async () => ({}) })
    const article = isDocx
      ? makeArticle({ content_type: 'docx', docx_url: '/docs/sample.docx', docxUrl: '/docs/sample.docx' })
      : makeArticle()
    const props = { locale: 'zh' as const, article, isDocx, categoryLabel: '公司动态' }
    const html = await renderToString(createSSRApp(ArticleDetail, props))
    const container = document.createElement('div')
    container.innerHTML = html
    document.body.appendChild(container)

    const warnings: string[] = []
    const app = createSSRApp(ArticleDetail, props)
    app.config.warnHandler = message => { warnings.push(message) }
    try {
      app.mount(container)
      expect(warnings.filter(message => /hydration/i.test(message))).toEqual([])
      expect(container.querySelector('h1.article-title')?.textContent).toBe('公司动态一')
      expect(container.querySelector('.markdown-body') !== null).toBe(!isDocx)
    } finally {
      app.unmount()
      container.remove()
    }
  })
})