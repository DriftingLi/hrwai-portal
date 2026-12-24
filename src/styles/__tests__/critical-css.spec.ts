import { describe, it, expect } from 'vitest'
import { readFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { criticalCss } from '../critical-css'
import { heroTitleFontUrls } from '../../../config/heroTitleFonts'

const repoRoot = join(__dirname, '..', '..', '..')

/** 从 CSS 文本里取自定义属性表 */
function readTokens(css: string): Map<string, string> {
  const tokens = new Map<string, string>()
  for (const m of css.matchAll(/(--[\w-]+)\s*:\s*([^;}]+)[;}]/g)) {
    const name = m[1]
    const value = m[2]
    if (name && value) tokens.set(name, value.trim())
  }
  return tokens
}

// 首屏关键 CSS 内联在每份 HTML 里，是 design-tokens.css 的副本：两处必须同步。
describe('criticalCss', () => {
  const tokens = readTokens(readFileSync(join(repoRoot, 'assets/css/design-tokens.css'), 'utf8'))
  const inline = readTokens(criticalCss)

  it('keeps every inline variable aligned with design-tokens.css', () => {
    expect(inline.size).toBeGreaterThan(0)
    for (const [name, value] of inline) {
      expect(tokens.get(name), `design-tokens.css 缺少 ${name}`).toBe(value)
    }
  })

  it('inlines only the shared page background token', () => {
    expect([...inline.keys()]).toEqual(['--color-bg-page'])
  })

  it('uses the same background for html and body', () => {
    expect(criticalCss).toMatch(/html,body\{[^}]*background:var\(--color-bg-page\)/)
  })

  it('does not use ID selectors that would override component styles', () => {
    expect(criticalCss).not.toMatch(/(?:^|[};])#[\w-]+\s*[{,]/)
  })

  it('stays small enough to inline in every HTML document', () => {
    expect(criticalCss.length).toBeLessThan(512)
  })
})

describe('hero title fonts', () => {
  it('preloads only the font files used by the locale-specific titles', () => {
    expect(heroTitleFontUrls.zh.every((url) => url.includes('MiSans-Heavy'))).toBe(true)
    expect(heroTitleFontUrls.en).toHaveLength(1)
    expect(heroTitleFontUrls.en[0]).toContain('space-grotesk')
    const css = readFileSync(join(repoRoot, 'assets/css/hero-fonts.css'), 'utf8')
    const faces = [...css.matchAll(/@font-face\{[^}]+\}/g)].map((match) => match[0])
    const urls = [...heroTitleFontUrls.zh, ...heroTitleFontUrls.en]
    expect(faces).toHaveLength(urls.length)
    for (const url of urls) {
      expect(existsSync(join(repoRoot, 'public', url.slice(1)))).toBe(true)
      expect(faces.some((face) => face.includes(url) && face.includes('font-display:optional'))).toBe(true)
    }
  })
})
