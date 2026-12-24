import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

interface RedirectRule { source: string; destination: string; statusCode: number }
interface HeaderRule { source: string; headers: Array<{ key: string; value: string }> }
interface CacheRule { source: string; cacheTtl: number }
interface EdgeOneConfig {
  buildCommand: string
  installCommand: string
  nodeVersion: string
  outputDirectory: string
  redirects: RedirectRule[]
  headers: HeaderRule[]
  caches: CacheRule[]
}

function readRoot(name: string): string {
  return readFileSync(new URL('../../../../' + name, import.meta.url), 'utf8')
}

const config = JSON.parse(readRoot('edgeone.json')) as EdgeOneConfig

describe('edgeone.json deployment boundary', () => {
  it('builds the static Astro output into dist with the fixture-verified Node version', () => {
    expect(config.buildCommand).toContain('npm run build:astro')
    expect(config.buildCommand).toContain('scripts/verify-astro-dist.mjs')
    expect(config.installCommand).toBe('npm ci')
    expect(config.nodeVersion).toBe('22.17.1')
    expect(config.outputDirectory).toBe('./dist')
  })

  it('declares path-only redirects for hidden news categories and the deterministic merged product category', () => {
    const bySource = new Map(config.redirects.map(rule => [rule.source, rule]))
    expect(bySource.get('/news/exam')).toEqual({ source: '/news/exam', destination: '/news', statusCode: 302 })
    expect(bySource.get('/news/notice')).toEqual({ source: '/news/notice', destination: '/news', statusCode: 302 })
    for (const prefix of ['', '/en', '/ru']) {
      const node = prefix + '/products/attachments-accessories/mall-c151'
      expect(bySource.get(prefix + '/products/attachments-accessories/mall-c152')).toEqual({
        source: prefix + '/products/attachments-accessories/mall-c152',
        destination: node,
        statusCode: 301
      })
      expect(bySource.get(prefix + '/products/mall-c152')).toEqual({
        source: prefix + '/products/mall-c152',
        destination: node,
        statusCode: 301
      })
    }
    expect(config.redirects.length).toBeLessThanOrEqual(100)
    for (const rule of config.redirects) {
      expect(rule.source).not.toContain('?')
      expect(rule.destination).not.toContain('?')
      expect(rule.source.length).toBeLessThanOrEqual(500)
      expect(rule.destination.length).toBeLessThanOrEqual(500)
      expect([301, 302, 307, 308]).toContain(rule.statusCode)
    }
  })

  it('forces no-store for /api and the root redirect, immutable hashed assets, long-lived images/fonts and revalidated HTML', () => {
    const bySource = new Map(config.headers.map(rule => [rule.source, rule.headers]))
    const cacheControl = (source: string) => bySource.get(source)?.find(header => header.key.toLowerCase() === 'cache-control')?.value
    expect(cacheControl('/')).toBe('private, no-store')
    expect(bySource.get('/')?.find(header => header.key.toLowerCase() === 'vary')?.value).toContain('Accept-Language')
    expect(cacheControl('/api/*')).toBe('no-store')
    expect(cacheControl('/_astro/*')).toBe('public, max-age=31536000, immutable')
    expect(cacheControl('/fonts/site/*')).toBe('public, max-age=31536000, immutable')
    expect(cacheControl('/fonts/hero/*')).toBe('public, max-age=86400, stale-while-revalidate=604800')
    expect(cacheControl('/images/*')).toBe('public, max-age=86400, stale-while-revalidate=604800')
    for (const source of ['/*.html', '/sitemap.xml', '/robots.txt', '/indexes/*', '/zh', '/en', '/en/*', '/ru', '/ru/*', '/news', '/news/*', '/products', '/products/*', '/content', '/content/*', '/cases', '/cases/*', '/solutions', '/solutions/*']) {
      expect(cacheControl(source), source).toBe('public, max-age=0, must-revalidate')
    }
    expect(bySource.has('/*')).toBe(false)
    expect(config.headers.flatMap(rule => rule.headers).length).toBeLessThanOrEqual(30)
    for (const rule of config.headers) {
      for (const header of rule.headers) {
        expect(header.key).toMatch(/^[A-Za-z0-9-]{1,100}$/)
        expect(header.value.length).toBeGreaterThan(0)
        expect(header.value.length).toBeLessThanOrEqual(1000)
        expect(/^[\x20-\x7e]+$/.test(header.value)).toBe(true)
      }
    }
  })

  it('configures edge cache TTLs adapted from the old EdgeOne rules without a broad catch-all rule', () => {
    expect(config.caches).toEqual([
      { source: '/_astro/*', cacheTtl: 31536000 },
      { source: '/fonts/site/*', cacheTtl: 31536000 },
      { source: '/fonts/hero/*', cacheTtl: 86400 },
      { source: '/images/*', cacheTtl: 86400 }
    ])
    for (const rule of config.caches) {
      expect(Number.isInteger(rule.cacheTtl)).toBe(true)
      expect(rule.cacheTtl).toBeGreaterThanOrEqual(0)
    }
  })
})

describe('EdgeOne runtime source constraints', () => {
  const sources = [
    'edge-functions/_lib/portal-proxy.ts',
    'edge-functions/api/portal/inquiries.ts',
    'edge-functions/api/featured-content/[id]/view.ts',
    'middleware.ts'
  ]

  it('uses only Web standard APIs: no Node built-ins, process.env, new Headers(), Response.json() or require', () => {
    for (const file of sources) {
      const source = readRoot(file)
      expect(source, file).not.toMatch(/process\.env/)
      expect(source, file).not.toMatch(/new\s+Headers\s*\(/)
      expect(source, file).not.toMatch(/Response\.json\s*\(/)
      expect(source, file).not.toMatch(/from ['"](?:node:|fs|path|http|https|crypto)['"]/)
      expect(source, file).not.toMatch(/\brequire\s*\(/)
      expect(source, file).not.toMatch(/console\.(?:log|info|warn|error)\s*\(/)
    }
  })

  it('keeps edge-functions limited to the two write endpoints and underscore-prefixed internal modules', () => {
    const inquiries = readRoot('edge-functions/api/portal/inquiries.ts')
    const view = readRoot('edge-functions/api/featured-content/[id]/view.ts')
    expect(inquiries).not.toContain('/api/portal/products')
    expect(inquiries).not.toContain('/static/')
    expect(view).not.toContain('/api/portal/products')
    expect(view).not.toContain('/static/')
  })
})

describe('.env.example contract', () => {
  const text = readRoot('.env.example')
  const lines = text.split(/\r?\n/).filter(line => /^[A-Z0-9_]+=/.test(line))
  const names = lines.map(line => line.slice(0, line.indexOf('=')))

  it('documents only PORTAL_* variables for snapshot build and edge runtime', () => {
    for (const name of [
      'PORTAL_SITE_URL', 'PORTAL_SNAPSHOT_MODE', 'PORTAL_API_BASE', 'PORTAL_MEDIA_BASE',
      'PORTAL_TRAINING_URL', 'PORTAL_ICP', 'PORTAL_BAIDU_VERIFICATION', 'PORTAL_SNAPSHOT_TIMEOUT_MS',
      'PORTAL_API_ORIGIN_TOKEN'
    ]) {
      expect(names).toContain(name)
    }
    expect(names.every(name => name.startsWith('PORTAL_'))).toBe(true)
    expect(text).not.toMatch(/NUXT_|WRANGLER|CLOUDFLARE|CF_/i)
  })

  it('leaves the origin token and other secrets as empty placeholders', () => {
    const line = lines.find(item => item.startsWith('PORTAL_API_ORIGIN_TOKEN='))
    expect(line).toBe('PORTAL_API_ORIGIN_TOKEN=')
  })
})