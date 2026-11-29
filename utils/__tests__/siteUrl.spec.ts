import { describe, it, expect } from 'vitest'
import { buildServiceUrl, buildSiteUrl } from '../siteUrl'

describe('buildServiceUrl', () => {
  it('根路径保留尾斜杠', () => {
    expect(buildServiceUrl('https://training.gdyidao.cn', '/')).toBe('https://training.gdyidao.cn/')
  })

  it('子路径直接拼接', () => {
    expect(buildServiceUrl('https://training.gdyidao.cn', '/ai-assistant')).toBe(
      'https://training.gdyidao.cn/ai-assistant'
    )
  })

  it('基址尾斜杠被归一', () => {
    expect(buildServiceUrl('https://training.gdyidao.cn/', '/x')).toBe('https://training.gdyidao.cn/x')
  })

  it('基址缺失时退化为相对路径（本地开发）', () => {
    expect(buildServiceUrl('', '/history')).toBe('/history')
  })
})

describe('buildSiteUrl', () => {
  it('拼接站点地址与路径（容忍重复斜杠）', () => {
    expect(buildSiteUrl('/', 'https://www.example.com/')).toBe('https://www.example.com/')
    expect(buildSiteUrl('/news', 'https://www.example.com')).toBe('https://www.example.com/news')
  })

  it('canonical 统一 www 固定版：裸域自动补 www', () => {
    expect(buildSiteUrl('/', 'https://example.com')).toBe('https://www.example.com/')
    expect(buildSiteUrl('/content/5', 'https://example.com')).toBe(
      'https://www.example.com/content/5'
    )
  })

  it('带端口的裸域补 www 且保留端口', () => {
    expect(buildSiteUrl('/', 'https://example.com:8443')).toBe('https://www.example.com:8443/')
  })

  it('IP / localhost 不加 www', () => {
    expect(buildSiteUrl('/', 'https://127.0.0.1')).toBe('https://127.0.0.1/')
    expect(buildSiteUrl('/', 'https://localhost:3000')).toBe('https://localhost:3000/')
  })

  it('未配置站点地址回退为相对路径', () => {
    expect(buildSiteUrl('/news', '')).toBe('/news')
  })
})
