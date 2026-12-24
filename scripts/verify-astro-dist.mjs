// Post-build verification for the Astro static artifact boundary.
// Run after `npm run build` (or `npm run build:fixture`): node scripts/verify-astro-dist.mjs
// Fails if required static outputs or enumerated routes are missing, or if any Nuxt / Cloudflare /
// server / Cloud Functions entry leaks into dist/.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, extname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const dist = join(root, 'dist')
const failures = []

function fail(message) {
  failures.push(message)
}

function requireFile(relativePath) {
  const full = join(dist, relativePath)
  if (!existsSync(full) || !statSync(full).isFile()) {
    fail(`missing static output: dist/${relativePath}`)
    return ''
  }
  return readFileSync(full, 'utf8')
}

if (!existsSync(dist) || !statSync(dist).isDirectory()) {
  console.error('[astro-dist] dist/ is missing; run the static Astro build first.')
  process.exit(1)
}

const indexHtml = requireFile('index.html')
const notFoundHtml = requireFile('404.html')
const sitemapXml = requireFile('sitemap.xml')
const robotsTxt = requireFile('robots.txt')
requireFile('baidu_verify_codeva-XN3yApWheb.html')

const KEY_PAGES = [
  'zh/index.html', 'en/index.html', 'ru/index.html',
  'news/index.html', 'products/index.html', 'cases/index.html', 'solutions/index.html'
]
for (const page of KEY_PAGES) requireFile(page)

for (const name of ['site', 'products', 'featured-zh', 'featured-en', 'featured-ru', 'cases', 'routes']) {
  const raw = requireFile(`indexes/${name}.json`)
  if (!raw) continue
  try {
    JSON.parse(raw)
  } catch {
    fail(`static index is not valid JSON: dist/indexes/${name}.json`)
  }
}

if (indexHtml && !indexHtml.includes('portal_locale')) fail('dist/index.html is missing the static locale fallback')
if (indexHtml && !indexHtml.includes('/zh')) fail('dist/index.html is missing the language fallback links')
if (notFoundHtml && !/noindex/i.test(notFoundHtml)) fail('dist/404.html must be marked noindex')
if (sitemapXml && !sitemapXml.includes('<urlset')) fail('dist/sitemap.xml is not a sitemap urlset')
if (sitemapXml && !sitemapXml.includes('<loc>http')) fail('dist/sitemap.xml has no absolute <loc> entries')
if (robotsTxt && !/^User-agent: \*/m.test(robotsTxt)) fail('dist/robots.txt is missing User-agent')
if (robotsTxt && !/^Sitemap: https?:\/\//m.test(robotsTxt)) fail('dist/robots.txt is missing an absolute Sitemap line')

// Every route enumerated into the static routes index must have its own HTML document.
let routeCount = 0
const routesRaw = existsSync(join(dist, 'indexes/routes.json')) ? readFileSync(join(dist, 'indexes/routes.json'), 'utf8') : ''
if (routesRaw) {
  try {
    const parsed = JSON.parse(routesRaw)
    const routes = Array.isArray(parsed.routes) ? parsed.routes : []
    routeCount = routes.length
    if (!routeCount) fail('dist/indexes/routes.json contains no routes')
    for (const route of routes) {
      const routePath = route && typeof route.path === 'string' ? route.path : ''
      if (!routePath.startsWith('/')) {
        fail(`invalid route path in dist/indexes/routes.json: ${JSON.stringify(routePath)}`)
        continue
      }
      const rel = routePath === '/' ? 'index.html' : routePath.replace(/^\/+|\/+$/g, '') + '/index.html'
      if (!existsSync(join(dist, rel))) fail(`route has no static HTML document: ${routePath} (expected dist/${rel})`)
    }
  } catch {
    // Already reported above as invalid JSON.
  }
}

const FORBIDDEN_TOP_LEVEL = new Set([
  'server', 'server.mjs', 'server.js', 'functions', 'cloud-functions', 'node-functions',
  'edge-functions', '_worker.js', 'worker.js', 'ssr-node', 'nitro.json', 'entry.mjs',
  '_headers', '_redirects', '_routes.json', '_nuxt', '.wrangler', 'wrangler.jsonc', '.dev.vars'
])
const FORBIDDEN_SEGMENTS = ['cloud-functions', 'cloudfunctions', 'ssr-node', 'edge-functions', '_nuxt', '.wrangler', 'nitro']
const LEGACY_MARKERS = [
  ['__NUXT__', /__NUXT__/],
  ['/_nuxt/', /\/_nuxt\//],
  ['cloudflare_module', /cloudflare_module/],
  ['Cloudflare-CDN-Cache-Control', /Cloudflare-CDN-Cache-Control/],
  ['wrangler.jsonc', /wrangler\.jsonc/]
]
const TEXT_EXTENSIONS = new Set(['.html', '.js', '.mjs', '.json', '.css', '.txt', '.xml', '.map'])
const files = []

function walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    const rel = relative(dist, full).split('\\').join('/')
    if (entry.isDirectory()) {
      if (rel === entry.name && FORBIDDEN_TOP_LEVEL.has(entry.name)) fail(`forbidden server/Nuxt/Cloudflare entry in dist: ${rel}/`)
      if (FORBIDDEN_SEGMENTS.some(segment => rel.split('/').includes(segment))) fail(`forbidden directory in dist: ${rel}/`)
      walk(full)
      continue
    }
    files.push(rel)
    if (rel === entry.name && FORBIDDEN_TOP_LEVEL.has(entry.name)) fail(`forbidden server/Nuxt/Cloudflare entry in dist: ${rel}`)
    if (/\.(?:mjs|cjs)$/.test(entry.name) && !rel.startsWith('_astro/')) fail(`unexpected server script in dist: ${rel}`)
    if (TEXT_EXTENSIONS.has(extname(entry.name))) {
      const text = readFileSync(full, 'utf8')
      for (const [label, pattern] of LEGACY_MARKERS) {
        if (pattern.test(text)) fail(`legacy marker ${label} found in dist/${rel}`)
      }
    }
  }
}
walk(dist)

if (failures.length) {
  console.error('[astro-dist] static boundary check failed:')
  for (const message of failures) console.error('  - ' + message)
  process.exit(1)
}

const htmlCount = files.filter(file => file.endsWith('.html')).length
console.log(
  `[astro-dist] OK: ${files.length} static files, ${routeCount} static routes, ${htmlCount} HTML documents; ` +
  'index/404/sitemap/robots/indexes present; no server, Nuxt, Cloudflare or cloud-functions artifact.'
)
