import { describe, it, expect } from 'vitest'
import { readFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { criticalCss } from '../criticalCss'
import { heroTitleFontUrls } from '../heroTitleFonts'

const repoRoot = join(__dirname, '..', '..')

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

// 首屏关键 CSS 内联在每份 HTML 里，是 design-tokens.css 的**副本**：
// 两处必须同步，否则首帧底色和外部样式表接管后的底色会对不上（闪一下）。
// 这条测试就是那道闸——改了 design-tokens 里的值，这里会红，提示同步 criticalCss。
describe('criticalCss', () => {
  const tokens = readTokens(readFileSync(join(repoRoot, 'assets/css/design-tokens.css'), 'utf8'))
  const inline = readTokens(criticalCss)

  it('内联的每个变量都与 design-tokens.css 取值一致', () => {
    expect(inline.size).toBeGreaterThan(0)
    for (const [name, value] of inline) {
      expect(tokens.get(name), `design-tokens.css 缺少 ${name}`).toBe(value)
    }
  })

  it('只内联共享页面底色', () => {
    expect([...inline.keys()]).toEqual(['--color-bg-page'])
  })

  it('html/body 使用同一个底色', () => {
    expect(criticalCss).toMatch(/html,body\{[^}]*background:var\(--color-bg-page\)/)
  })

  it('选择器不压过组件样式：不能出现 ID 选择器', () => {
    // .hero[data-v-xxx] 是入口样式表里的真实规则，必须能覆盖这段内联样式；
    // 用 ID 选择器会把它的覆盖顶回去。注意别把 #0B1120 这类色值当成选择器。
    expect(criticalCss).not.toMatch(/(?:^|[};])#[\w-]+\s*[{,]/)
  })

  it('足够小：内联样式不进缓存，每份 HTML 都要带', () => {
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
