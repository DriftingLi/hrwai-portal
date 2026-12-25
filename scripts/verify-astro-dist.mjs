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

function requireLocalImage(src, context) {
  if (!src.startsWith('/images/')) return
  const relativePath = src.replace(/[?#].*$/, '').slice(1)
  const full = join(dist, relativePath)
  if (!existsSync(full) || !statSync(full).isFile()) {
    fail(`${context}: local image not found: ${src} (expected dist/${relativePath})`)
  }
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

const RUNTIME_INDEXES = ['products', 'featured-zh', 'featured-en', 'featured-ru', 'cases']
let productsIndex
for (const name of RUNTIME_INDEXES) {
  const raw = requireFile(`indexes/${name}.json`)
  if (!raw) continue
  try {
    const parsed = JSON.parse(raw)
    const forbiddenKeys = new Set(['apiBase', 'mediaBase', 'icp', 'baiduVerification', 'originToken', 'origin_token'])
    const seen = new Set()
    const scan = value => {
      if (!value || typeof value !== 'object' || seen.has(value)) return
      seen.add(value)
      for (const [key, child] of Object.entries(value)) {
        if (forbiddenKeys.has(key)) fail(`static index leaks build/runtime config key "${key}": dist/indexes/${name}.json`)
        scan(child)
      }
    }
    scan(parsed)
    if (name === 'products') productsIndex = parsed
  } catch {
    fail(`static index is not valid JSON: dist/indexes/${name}.json`)
  }
}
for (const name of ['site', 'routes']) {
  if (existsSync(join(dist, `indexes/${name}.json`))) fail(`non-runtime build index must not ship: dist/indexes/${name}.json`)
}
const indexDir = join(dist, 'indexes')
if (existsSync(indexDir)) {
  for (const name of readdirSync(indexDir)) {
    if (!RUNTIME_INDEXES.includes(name.replace(/\.json$/, '')) || !name.endsWith('.json')) {
      fail(`unexpected file in dist/indexes: ${name}`)
    }
  }
}

const indexedProducts = Array.isArray(productsIndex?.products) ? productsIndex.products : []
for (const product of indexedProducts) {
  if (!product || typeof product !== 'object') continue
  const context = `product ${JSON.stringify(product.id ?? '(unknown)')} in dist/indexes/products.json`
  if (typeof product.image === 'string') requireLocalImage(product.image, context)
  if (Array.isArray(product.images)) {
    for (const image of product.images) {
      if (typeof image === 'string') requireLocalImage(image, context)
    }
  }
}

if (indexHtml && !indexHtml.includes('portal_locale')) fail('dist/index.html is missing the static locale fallback')
if (indexHtml && !indexHtml.includes('/zh')) fail('dist/index.html is missing the language fallback links')
if (notFoundHtml && !/noindex/i.test(notFoundHtml)) fail('dist/404.html must be marked noindex')
if (sitemapXml && !sitemapXml.includes('<urlset')) fail('dist/sitemap.xml is not a sitemap urlset')
if (sitemapXml && !sitemapXml.includes('<loc>http')) fail('dist/sitemap.xml has no absolute <loc> entries')
if (robotsTxt && !/^User-agent: \*/m.test(robotsTxt)) fail('dist/robots.txt is missing User-agent')
if (robotsTxt && !/^Sitemap: https?:\/\//m.test(robotsTxt)) fail('dist/robots.txt is missing an absolute Sitemap line')

// Every route enumerated into the static sitemap must have its own HTML document with a matching canonical URL.
let routeCount = 0
const sitemapLocs = [...sitemapXml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match =>
  match[1].replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'")
)
routeCount = sitemapLocs.length
if (!routeCount) fail('dist/sitemap.xml contains no <loc> entries')
const seenRoutes = new Set()
for (const loc of sitemapLocs) {
  let routePath
  try {
    routePath = decodeURIComponent(new URL(loc).pathname)
  } catch {
    fail(`invalid absolute URL in dist/sitemap.xml: ${JSON.stringify(loc)}`)
    continue
  }
  if (!routePath.startsWith('/') || routePath === '/') {
    fail(`invalid route path in dist/sitemap.xml: ${JSON.stringify(routePath)}`)
    continue
  }
  if (seenRoutes.has(routePath)) fail(`duplicate route in dist/sitemap.xml: ${routePath}`)
  seenRoutes.add(routePath)
  const rel = routePath.replace(/^\/+|\/+$/g, '') + '/index.html'
  const htmlPath = join(dist, rel)
  if (!existsSync(htmlPath)) {
    fail(`sitemap route has no static HTML document: ${routePath} (expected dist/${rel})`)
    continue
  }
  const html = readFileSync(htmlPath, 'utf8')
  const canonicalHrefs = []
  for (const tagMatch of html.matchAll(/<link\b[^>]*>/gi)) {
    const tag = tagMatch[0]
    const relMatch = tag.match(/(?:^|\s)rel\s*=\s*(?:"([^"]*)"|'([^']*)')/i)
    const relValue = relMatch ? (relMatch[1] ?? relMatch[2]) : ''
    if (!relValue.split(/\s+/).some(token => token.toLowerCase() === 'canonical')) continue
    const hrefMatch = tag.match(/(?:^|\s)href\s*=\s*(?:"([^"]*)"|'([^']*)')/i)
    canonicalHrefs.push(hrefMatch ? (hrefMatch[1] ?? hrefMatch[2]) : '')
  }
  if (!canonicalHrefs.length) {
    fail(`sitemap route is missing a canonical link: routePath=${routePath}, loc=${loc}, canonical=(none)`)
  } else if (canonicalHrefs.some(href => href !== loc)) {
    fail(`sitemap loc does not match canonical: routePath=${routePath}, loc=${loc}, canonical=${canonicalHrefs.map(href => JSON.stringify(href)).join(', ')}`)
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

// 中文正文 MiSans（Regular/Demibold）必须按需加载：样式表与字体切片随构建产出，
// 但初始 HTML 不得静态链接该样式表或内联其 @font-face；由布局脚本在首屏后注入。
const bodyFontCss = requireFile('fonts/body/misans.css')
if (bodyFontCss) {
  if (!bodyFontCss.includes('MiSans-Regular') || !bodyFontCss.includes('MiSans-Demibold')) {
    fail('dist/fonts/body/misans.css is missing MiSans Regular/Demibold faces')
  }
  const fontUrls = [...new Set([...bodyFontCss.matchAll(/url\(['"]?([^'")]+\.woff2)['"]?\)/g)].map(match => match[1]))]
  if (fontUrls.length < 20) fail('dist/fonts/body/misans.css has too few woff2 slices')
  for (const url of fontUrls) {
    const file = join(dist, 'fonts', 'body', url)
    if (!existsSync(file) || !statSync(file).size) fail(`missing lazy body font slice: dist/fonts/body/${url}`)
  }
}
for (const file of files.filter(name => name.endsWith('.html'))) {
  const html = readFileSync(join(dist, file), 'utf8')
  const blockingBodyStylesheet = [...html.matchAll(/<link\b[^>]*>/gi)].some(tag =>
    /rel=["']?stylesheet/i.test(tag[0]) && /fonts\/body\//.test(tag[0])
  )
  const inlineBodyFaces = /@font-face\s*\{[^}]*MiSans-(?:Regular|Demibold)/i.test(html)
  if (blockingBodyStylesheet || inlineBodyFaces) fail(`zh body fonts must be lazy-loaded, not render-blocking in dist/${file}`)
  for (const tag of html.matchAll(/<img\b[^>]*>/gi)) {
    const srcMatch = tag[0].match(/(?:^|\s)src\s*=\s*(?:"([^"]*)"|'([^']*)')/i)
    const src = srcMatch ? (srcMatch[1] ?? srcMatch[2]) : ''
    requireLocalImage(src, `dist/${file} <img>`)
  }
}
const htmlFiles = files.filter(name => name.endsWith('.html'))
const loaderInExternalJs = files.filter(name => name.endsWith('.js')).some(file => readFileSync(join(dist, file), 'utf8').includes('fonts/body/misans.css'))
const loaderInHtmlModule = htmlFiles.some(file => {
  const html = readFileSync(join(dist, file), 'utf8')
  const index = html.indexOf('fonts/body/misans.css')
  if (index < 0) return false
  const tagStart = html.lastIndexOf('<script', index)
  return tagStart >= 0 && /type=["']?module/i.test(html.slice(tagStart, tagStart + 120))
})
if (!loaderInExternalJs && !loaderInHtmlModule) {
  fail('dist is missing a deferred/module lazy zh body font loader (fonts/body/misans.css reference)')
}

if (failures.length) {
  console.error('[astro-dist] static boundary check failed:')
  for (const message of failures) console.error('  - ' + message)
  process.exit(1)
}

const htmlCount = files.filter(file => file.endsWith('.html')).length
console.log(
  `[astro-dist] OK: ${files.length} static files, ${routeCount} sitemap routes, ${htmlCount} HTML documents; ` +
  'index/404/sitemap/robots/indexes present; no server, Nuxt, Cloudflare or cloud-functions artifact.'
)
