import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { GET as getRobots } from '../../../pages/robots.txt'
import { GET as getSitemap } from '../../../pages/sitemap.xml'

const ENV_KEYS = ['PORTAL_SITE_URL', 'PORTAL_SNAPSHOT_MODE', 'PORTAL_API_BASE', 'PORTAL_MEDIA_BASE', 'PORTAL_SNAPSHOT_TIMEOUT_MS'] as const
let saved: Record<string, string | undefined> = {}

beforeEach(() => {
  saved = Object.fromEntries(ENV_KEYS.map(key => [key, process.env[key]]))
  process.env.PORTAL_SITE_URL = 'https://hrwai.cn/'
  process.env.PORTAL_SNAPSHOT_MODE = 'fixture'
  delete process.env.PORTAL_API_BASE
  delete process.env.PORTAL_MEDIA_BASE
  delete process.env.PORTAL_SNAPSHOT_TIMEOUT_MS
})

afterEach(() => {
  for (const key of ENV_KEYS) {
    if (saved[key] === undefined) delete process.env[key]
    else process.env[key] = saved[key]
  }
})

describe('static sitemap.xml endpoint', () => {
  it('renders sitemap XML from the same fixture snapshot as the pages', async () => {
    const response = await getSitemap({} as never)
    expect(response.status).toBe(200)
    expect(response.headers.get('content-type')).toContain('xml')
    const xml = await response.text()
    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true)
    expect(xml).toContain('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">')
    expect(xml).toContain('<loc>https://www.hrwai.cn/zh</loc>')
    expect(xml).toContain('<loc>https://www.hrwai.cn/en</loc>')
    expect(xml).toContain('<loc>https://www.hrwai.cn/ru</loc>')
    expect(xml).toContain('<loc>https://www.hrwai.cn/content/101</loc>')
    expect(xml).not.toContain('<loc>https://www.hrwai.cn/</loc>')
    expect(xml).not.toContain('/news/exam')
    expect(xml).not.toContain('/news/notice')
  })
})

describe('static robots.txt endpoint', () => {
  it('allows crawling and points at the static sitemap absolute URL', async () => {
    const response = await getRobots({} as never)
    expect(response.status).toBe(200)
    expect(response.headers.get('content-type')).toContain('text/plain')
    const body = await response.text()
    expect(body).toBe('User-agent: *\nAllow: /\n\nSitemap: https://www.hrwai.cn/sitemap.xml\n')
  })
})
