import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { parseBuildEnv } from '../../../config/env'
import { loadFixtureSnapshot } from '../../../snapshot/fixture'
import { enumerateStaticRoutes } from '../../../snapshot/routes'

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

function matchesSource(source: string, path: string): boolean {
  const body = source.split('*').map(part => part.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*')
  return new RegExp('^' + body + '$').test(path)
}

function isWildcard(source: string): boolean {
  return source.endsWith('/*') && !source.slice(0, -2).includes('*')
}

function sourcesOverlap(a: string, b: string): boolean {
  if (!isWildcard(a) && !isWildcard(b)) return a === b
  if (!isWildcard(a)) return matchesSource(b, a)
  if (!isWildcard(b)) return matchesSource(a, b)
  const pa = a.slice(0, -1)
  const pb = b.slice(0, -1)
  return pa.startsWith(pb) || pb.startsWith(pa)
}

describe('edgeone.json deployment boundary', () => {
  it('builds the static Astro output into dist with the fixture-verified Node version', () => {
    expect(config.buildCommand).toBe('npm run build && node scripts/verify-astro-dist.mjs')
    expect(config.installCommand).toBe('npm ci')
    expect(config.nodeVersion).toBe('24.5.0')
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
    for (const path of ['/fonts/hero/font.woff2', '/fonts/body/misans.css']) {
      const matched = config.headers.filter(rule => matchesSource(rule.source, path))
      expect(matched.map(rule => rule.source)).toEqual(['/fonts/*'])
      expect(cacheControl('/fonts/*')).toBe('public, max-age=86400, stale-while-revalidate=604800')
    }
    expect(cacheControl('/images/*')).toBe('public, max-age=86400, stale-while-revalidate=604800')
    for (const source of ['/sitemap.xml', '/robots.txt', '/indexes/*', '/zh', '/zh/*', '/buyback', '/buyback/*', '/en', '/en/*', '/ru', '/ru/*', '/news', '/news/*', '/products', '/products/*', '/product/*', '/content/*', '/cases', '/cases/*', '/solutions', '/solutions/*', '/404.html', '/index.html', '/baidu_verify_codeva-XN3yApWheb.html']) {
      expect(cacheControl(source), source).toBe('public, max-age=0, must-revalidate')
    }
    expect(bySource.has('/*')).toBe(false)
    expect(bySource.has('/*.html')).toBe(false)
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

  it('keeps header sources pairwise non-overlapping and matches every static route and HTML document exactly once', () => {
    const sources = config.headers.map(rule => rule.source)
    expect(new Set(sources).size).toBe(sources.length)
    for (let i = 0; i < sources.length; i += 1) {
      for (let j = i + 1; j < sources.length; j += 1) {
        expect(sourcesOverlap(sources[i]!, sources[j]!), sources[i] + ' overlaps ' + sources[j]).toBe(false)
      }
    }

    const env = { PORTAL_SITE_URL: 'https://www.hrwai.cn', PORTAL_SNAPSHOT_MODE: 'fixture' }
    const routes = enumerateStaticRoutes(loadFixtureSnapshot(parseBuildEnv(env)))
    expect(routes.length).toBeGreaterThan(100)
    const documents = routes.map(route => route.path + '/index.html')
    const allPaths = [
      ...routes.map(route => route.path),
      ...documents,
      '/index.html',
      '/404.html',
      '/baidu_verify_codeva-XN3yApWheb.html'
    ]
    for (const path of allPaths) {
      const matched = config.headers.filter(rule => matchesSource(rule.source, path))
      expect(matched.map(rule => rule.source), path).toHaveLength(1)
      expect(matched[0]!.headers.find(header => header.key.toLowerCase() === 'cache-control')?.value, path).toBe('public, max-age=0, must-revalidate')
    }
    // 中文产品详情 `/product/<code>` 过去没有命中规则，必须与其它 HTML 一样可重新验证。
    expect(matchesSource('/product/*', '/product/nte240')).toBe(true)
    expect(matchesSource('/product/*', '/products/excavators')).toBe(false)
  })

  it('configures long-lived static asset TTLs and explicit zero-TTL rules for HTML and runtime indexes', () => {
    const longLivedRules = [
      { source: '/_astro/*', cacheTtl: 31536000 },
      { source: '/fonts/hero/*', cacheTtl: 86400 },
      { source: '/fonts/body/*', cacheTtl: 86400 },
      { source: '/images/*', cacheTtl: 86400 }
    ]
    const zeroTtlSources = [
      '/',
      '/zh', '/zh/*', '/buyback', '/buyback/*', '/en', '/en/*', '/ru', '/ru/*',
      '/news', '/news/*', '/products', '/products/*', '/product/*', '/content/*',
      '/cases', '/cases/*', '/solutions', '/solutions/*',
      '/404.html', '/index.html', '/baidu_verify_codeva-XN3yApWheb.html',
      '/indexes/*', '/sitemap.xml', '/robots.txt'
    ]
    const bySource = new Map(config.caches.map(rule => [rule.source, rule]))
    for (const rule of longLivedRules) {
      expect(bySource.get(rule.source), rule.source).toEqual(rule)
    }
    for (const source of zeroTtlSources) {
      expect(bySource.get(source), source).toEqual({ source, cacheTtl: 0 })
    }
    expect(config.caches).toHaveLength(longLivedRules.length + zeroTtlSources.length)
    expect(bySource.has('/*')).toBe(false)
    expect(bySource.has('/api/*')).toBe(false)

    const sources = config.caches.map(rule => rule.source)
    expect(new Set(sources).size).toBe(sources.length)
    for (let i = 0; i < sources.length; i += 1) {
      for (let j = i + 1; j < sources.length; j += 1) {
        expect(sourcesOverlap(sources[i]!, sources[j]!), sources[i] + ' overlaps ' + sources[j]).toBe(false)
      }
    }
    for (const rule of config.caches) {
      expect(Number.isInteger(rule.cacheTtl)).toBe(true)
      expect(rule.cacheTtl).toBeGreaterThanOrEqual(0)
    }

    const env = { PORTAL_SITE_URL: 'https://www.hrwai.cn', PORTAL_SNAPSHOT_MODE: 'fixture' }
    const routes = enumerateStaticRoutes(loadFixtureSnapshot(parseBuildEnv(env)))
    const allPaths = [
      ...routes.map(route => route.path),
      ...routes.map(route => route.path + '/index.html'),
      '/index.html',
      '/404.html',
      '/sitemap.xml',
      '/robots.txt',
      '/indexes/products.json',
      '/'
    ]
    for (const path of allPaths) {
      const matched = config.caches.filter(rule => matchesSource(rule.source, path))
      expect(matched.map(rule => rule.source), path).toHaveLength(1)
      expect(matched[0]!.cacheTtl, path).toBe(0)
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
      'PORTAL_ICP', 'PORTAL_BAIDU_VERIFICATION', 'PORTAL_SNAPSHOT_TIMEOUT_MS',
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
