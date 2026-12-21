import { describe, expect, it } from 'vitest'
import { negotiateLocale } from '../../../utils/portalLocale'
import { cloudflareCountry } from '../requestCountry'

describe('Cloudflare 国家信息接入语言判断', () => {
  it('读取 Nitro 从 request.cf 注入的 country', () => {
    expect(cloudflareCountry({ cf: { country: 'CN' } })).toBe('CN')
    expect(cloudflareCountry({ cf: { country: 'RU' } })).toBe('RU')
  })

  it('本地和其他运行环境缺少 cf 时安全回退', () => {
    expect(cloudflareCountry(undefined)).toBeUndefined()
    expect(cloudflareCountry({})).toBeUndefined()
    expect(cloudflareCountry({ cf: null })).toBeUndefined()
    expect(cloudflareCountry({ cf: { country: '' } })).toBeUndefined()
    expect(cloudflareCountry({ cf: { country: 123 } })).toBeUndefined()
  })

  it('Cookie 与浏览器语言仍优先于国家，国家只作最后兜底', () => {
    const country = cloudflareCountry({ cf: { country: 'CN' } })
    expect(negotiateLocale('portal_locale=ru', 'zh-CN', country)).toBe('ru')
    expect(negotiateLocale(undefined, 'ru-RU,ru;q=0.9', country)).toBe('ru')
    expect(negotiateLocale(undefined, undefined, country)).toBe('zh')
    expect(negotiateLocale(undefined, undefined, cloudflareCountry({ cf: { country: 'US' } }))).toBe('en')
  })
})
