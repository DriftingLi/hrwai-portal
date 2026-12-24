import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { ZH_BODY_FONT_HREF, shouldLoadZhBodyFonts } from '../body-fonts'

const root = join(__dirname, '..', '..', '..')
const read = (path: string) => readFileSync(join(root, path), 'utf8')

describe('zh-CN body fonts', () => {
  it('targets the generated lazy stylesheet and loads it only for zh page languages', () => {
    expect(ZH_BODY_FONT_HREF).toBe('/fonts/body/misans.css')
    for (const language of ['zh-CN', 'zh', 'ZH-cn', ' zh-CN ']) expect(shouldLoadZhBodyFonts(language), language).toBe(true)
    for (const language of ['en', 'ru', 'ru-RU', 'en-US', '', null, undefined]) expect(shouldLoadZhBodyFonts(language), String(language)).toBe(false)
  })

  it('keeps the misans dependency and generates Regular/Demibold slices instead of importing them eagerly', () => {
    const pkg = JSON.parse(read('package.json')) as { dependencies: Record<string, string>; scripts: Record<string, string> }
    expect(pkg.dependencies.misans).toBeTruthy()
    expect(pkg.scripts['gen:body-fonts']).toBe('node scripts/gen-body-fonts.mjs')
    expect(pkg.scripts.prebuild).toContain('gen:body-fonts')
    expect(pkg.scripts['prebuild:fixture']).toContain('gen:body-fonts')
    const generator = read('scripts/gen-body-fonts.mjs')
    expect(generator).toContain('MiSans-Regular.min.css')
    expect(generator).toContain('MiSans-Demibold.min.css')
    expect(generator).toContain("'public', 'fonts', 'body'")
    const loader = read('src/site/body-fonts.ts')
    expect(loader).not.toMatch(/from ['\"]misans|import\(['\"]misans/)
    const layout = read('src/layouts/PortalLayout.astro')
    expect(layout).toContain('scheduleZhBodyFonts()')
    expect(layout).not.toMatch(/@import\s+['\"]misans|import\s+['\"]misans/)
    expect(read('src/styles/portal.css')).not.toContain('misans')
  })
})
