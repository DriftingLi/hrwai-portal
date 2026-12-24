// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import DocxDocument from '../DocxDocument.vue'
import { newsCopyWithLocale } from '../../../i18n/copy'

const renderAsync = vi.hoisted(() => vi.fn())
vi.mock('docx-preview', () => ({ renderAsync }))

const fetchMock = vi.fn()
let wrapper: VueWrapper | undefined
beforeEach(() => {
  renderAsync.mockReset()
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})
afterEach(() => { wrapper?.unmount(); wrapper = undefined; vi.unstubAllGlobals() })

describe('DocxDocument', () => {
  it('downloads the Word file in the browser and mounts the rendered nodes', async () => {
    fetchMock.mockResolvedValue({ ok: true, status: 200, blob: async () => new Blob(['docx']) })
    renderAsync.mockImplementation(async (_blob: Blob, body: HTMLElement, styles: HTMLElement) => {
      const section = document.createElement('section');
      section.className = 'docx';
      const article = document.createElement('article');
      const p = document.createElement('p');
      p.textContent = 'Word 正文';
      article.appendChild(p); section.appendChild(article); body.appendChild(section);
      const style = document.createElement('style'); style.textContent = '.docx{}'; styles.appendChild(style);
      return { stylesPart: { styles: [] } };
    })
    wrapper = mount(DocxDocument, { props: { src: 'https://cdn.example.com/demo.docx', copy: newsCopyWithLocale('zh') }, attachTo: document.body })
    await flushPromises()
    expect(fetchMock).toHaveBeenCalledWith('https://cdn.example.com/demo.docx')
    expect(renderAsync).toHaveBeenCalledTimes(1)
    expect(wrapper.get('.docx-document__body').text()).toContain('Word 正文')
    expect(wrapper.get('.docx-document__style').html()).toContain('<style>')
  })

  it('shows the localized error when the document cannot be downloaded', async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 404, blob: async () => new Blob([]) })
    wrapper = mount(DocxDocument, { props: { src: 'https://cdn.example.com/missing.docx', copy: newsCopyWithLocale('en') }, attachTo: document.body })
    await flushPromises()
    const alert = wrapper.get('.docx-error')
    expect(alert.attributes('role')).toBe('alert')
    expect(alert.text()).toContain('Unable to load the document')
  })
})