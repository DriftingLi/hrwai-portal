// Post-build verification for the Astro static artifact boundary.
// Run after `astro build`: node scripts/verify-astro-dist.mjs
// Fails if required static outputs are missing or if any server / Cloud Functions entry leaks into dist/.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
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
if (sitemapXml && !sitemapXml.includes('<urlset') ) fail('dist/sitemap.xml is not a sitemap urlset')
if (sitemapXml && !sitemapXml.includes('<loc>http')) fail('dist/sitemap.xml has no absolute <loc> entries')
if (robotsTxt && !/^User-agent: \*/m.test(robotsTxt)) fail('dist/robots.txt is missing User-agent')
if (robotsTxt && !/^Sitemap: https?:\/\//m.test(robotsTxt)) fail('dist/robots.txt is missing an absolute Sitemap line')

const FORBIDDEN_TOP_LEVEL = new Set([
  'server', 'server.mjs', 'server.js', 'functions', 'cloud-functions', 'node-functions',
  'edge-functions', '_worker.js', 'worker.js', 'ssr-node', 'nitro.json', 'entry.mjs'
])
const FORBIDDEN_SEGMENTS = ['cloud-functions', 'cloudfunctions', 'ssr-node', 'edge-functions']
const files = []

function walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    const rel = relative(dist, full).split('\\').join('/')
    if (entry.isDirectory()) {
      if (rel === entry.name && FORBIDDEN_TOP_LEVEL.has(entry.name)) fail(`forbidden server/function entry in dist: ${rel}/`)
      if (FORBIDDEN_SEGMENTS.some(segment => rel.split('/').includes(segment))) fail(`forbidden function directory in dist: ${rel}/`)
      walk(full)
      continue
    }
    files.push(rel)
    if (rel === entry.name && FORBIDDEN_TOP_LEVEL.has(entry.name)) fail(`forbidden server/function entry in dist: ${rel}`)
    if (/\.(?:mjs|cjs)$/.test(entry.name) && !rel.startsWith('_astro/')) fail(`unexpected server script in dist: ${rel}`)
  }
}
walk(dist)

if (failures.length) {
  console.error('[astro-dist] static boundary check failed:')
  for (const message of failures) console.error('  - ' + message)
  process.exit(1)
}

console.log(`[astro-dist] OK: ${files.length} static files; index/404/sitemap/robots/indexes present; no server or cloud-functions entry.`)
