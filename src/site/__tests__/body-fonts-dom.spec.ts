import { afterEach, describe, expect, it, vi } from 'vitest'
import { ZH_BODY_FONT_HREF, loadZhBodyFonts } from '../body-fonts'

interface FakeLink {
  rel: string
  href: string
  attrs: Record<string, string>
  listeners: Record<string, Array<() => void>>
  setAttribute(name: string, value: string): void
  addEventListener(name: string, callback: () => void): void
}

function fakeDocument(language: string) {
  const links: FakeLink[] = []
  return {
    links,
    document: {
      documentElement: { lang: language },
      querySelector: (selector: string) => selector === 'link[data-zh-body-fonts]' ? (links[0] ?? null) : null,
      createElement: (): FakeLink => ({
        rel: '', href: '', attrs: {}, listeners: {},
        setAttribute(name: string, value: string) { this.attrs[name] = value },
        addEventListener(name: string, callback: () => void) { (this.listeners[name] ??= []).push(callback) }
      }),
      head: { appendChild(link: FakeLink) { links.push(link) } }
    }
  }
}

afterEach(() => { vi.unstubAllGlobals() })

describe('lazy zh body font injection', () => {
  it('injects one non-blocking stylesheet link only on zh languages', async () => {
    const en = fakeDocument('en')
    vi.stubGlobal('document', en.document)
    await loadZhBodyFonts()
    expect(en.links).toHaveLength(0)

    const zh = fakeDocument('zh-CN')
    vi.stubGlobal('document', zh.document)
    const pending = loadZhBodyFonts()
    expect(zh.links).toHaveLength(1)
    expect(zh.links[0]!.rel).toBe('stylesheet')
    expect(zh.links[0]!.href).toBe(ZH_BODY_FONT_HREF)
    expect(zh.links[0]!.attrs['data-zh-body-fonts']).toBe('')
    zh.links[0]!.listeners.load!.forEach(callback => callback())
    await pending

    await loadZhBodyFonts('zh')
    expect(zh.links).toHaveLength(1)
  })
})
