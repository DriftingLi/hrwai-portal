import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const root = fileURLToPath(new URL('../../../../', import.meta.url))

function readRoot(name: string): string {
  return readFileSync(join(root, name), 'utf8')
}

function rootExists(name: string): boolean {
  return existsSync(join(root, name))
}

const pkg = JSON.parse(readRoot('package.json')) as {
  scripts: Record<string, string>
  dependencies: Record<string, string>
  devDependencies: Record<string, string>
  engines: { node: string }
}

describe('package scripts and dependencies', () => {
  it('uses Astro as the primary build, dev, preview, test and typecheck entrypoint', () => {
    expect(pkg.scripts.build).toBe('astro build')
    expect(pkg.scripts.dev).toBe('astro dev')
    expect(pkg.scripts.preview).toBe('astro preview')
    expect(pkg.scripts.test).toBe('vitest run')
    expect(pkg.scripts['build:fixture']).toContain('scripts/astro-fixture.mjs build')
    expect(pkg.scripts['dev:fixture']).toContain('scripts/astro-fixture.mjs dev')
    expect(pkg.scripts.typecheck).toContain('typecheck:astro')
    expect(pkg.scripts.typecheck).toContain('typecheck:edge')
    expect(pkg.scripts['typecheck:astro']).toContain('astro check')
    expect(pkg.scripts['typecheck:edge']).toContain('tsc -p tsconfig.edge.json')
    expect(pkg.scripts['gen:hero-fonts']).toContain('scripts/gen-hero-fonts.mjs')
    for (const legacy of ['generate', 'preview:cf', 'deploy:cf', 'build:astro', 'dev:astro', 'preview:astro']) {
      expect(pkg.scripts[legacy], legacy).toBeUndefined()
    }
    for (const [name, script] of Object.entries(pkg.scripts)) {
      expect(script, name).not.toMatch(/\bnuxt\b|wrangler|cloudflare/i)
    }
  })

  it('removes Nuxt, Nitro, Cloudflare Workers and obsolete router/fetch dependencies', () => {
    const all = { ...pkg.dependencies, ...pkg.devDependencies }
    for (const name of ['nuxt', '@nuxtjs/robots', '@nuxtjs/sitemap', '@nuxt/test-utils', 'wrangler', 'vue-router', 'ofetch']) {
      expect(all[name], name).toBeUndefined()
    }
    for (const name of ['astro', '@astrojs/vue', 'vue', 'marked', 'zod', 'docx-preview', 'libphonenumber-js', 'misans', '@fontsource/space-grotesk']) {
      expect(pkg.dependencies[name], name).toBeTruthy()
    }
    for (const name of ['@astrojs/check', '@vitejs/plugin-vue', 'vitest', 'happy-dom', '@vue/test-utils', 'typescript', 'subset-font']) {
      expect(pkg.devDependencies[name], name).toBeTruthy()
    }
  })

  it('requires a Node runtime compatible with Astro 7 and EdgeOne Makers', () => {
    expect(pkg.engines.node).toBe('>=22.23.4')
  })
})

describe('legacy Nuxt and Cloudflare files', () => {
  const removed = [
    'nuxt.config.ts', 'app.vue', 'error.vue', '.nuxtrc', 'wrangler.jsonc', '.dev.vars.example',
    'public/_headers', 'middleware/merged-product-category.global.ts',
    'server/middleware/api-proxy.ts', 'server/middleware/default-cache.ts', 'server/middleware/locale.ts',
    'server/plugins/cache-policy.ts', 'api/featured.ts', 'api/portalProducts.ts',
    'composables/useFeaturedApi.ts', 'composables/useProductCatalog.ts',
    'pages/index.vue', 'pages/zh.vue', 'components/home/HeroSlider.vue',
    'utils/markdown.ts', 'config/portalHero.ts', 'config/criticalCss.ts',
    'public/images/hero-bg.webp',
    'public/images/equipment-hero-480.webp', 'public/images/equipment-hero-800.webp', 'public/images/equipment-hero-1280.webp',
    'public/favicon-16x16.png', 'public/favicon-32x32.png', 'public/favicon-48x48.png'
  ]

  it('removes old Nuxt app/server/pages/config duplication rather than leaving compatibility shims', () => {
    for (const path of removed) expect(rootExists(path), path).toBe(false)
  })

  it('does not restore retired hero assets or the legacy static equipment catalog', () => {
    expect(readRoot('src/site/hero.ts')).not.toContain('portalHeroImage')
    const catalog = readRoot('src/catalog/equipment.ts')
    expect(catalog).not.toMatch(/export const equipment\b/)
  })

  it('uses plain Vitest configuration and Astro tsconfig without Nuxt inheritance', () => {
    const vitest = readRoot('vitest.config.ts')
    expect(vitest).toContain("from 'vitest/config'")
    expect(vitest).not.toContain('@nuxt/test-utils')
    const tsconfig = JSON.parse(readRoot('tsconfig.json')) as { extends?: string }
    expect(tsconfig.extends ?? '').not.toContain('.nuxt')
    expect(readRoot('tsconfig.astro.json')).not.toContain('.nuxt')
  })
})

function walkSources(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry)
    if (statSync(full).isDirectory()) {
      if (entry === '__tests__') continue
      walkSources(full, out)
    } else if (/\.(?:ts|vue|astro)$/.test(entry)) {
      out.push(full)
    }
  }
  return out
}

describe('Astro source boundary', () => {
  it('does not use Nuxt-only APIs, runtime read fetches or generic proxies in production source', () => {
    const files = [
      ...walkSources(join(root, 'src')),
      ...walkSources(join(root, 'edge-functions')),
      join(root, 'middleware.ts')
    ]
    const forbidden = [
      /\$fetch\s*\(/,
      /\buseFetch\s*\(/,
      /\buseAsyncData\s*\(/,
      /\buseRoute\s*\(/,
      /\buseRouter\s*\(/,
      /<NuxtLink\b/,
      /<ClientOnly\b/,
      /from ['"]nuxt['"]/,
      /from ['"]@nuxt\//,
      /from ['"]vue-router['"]/
    ]
    for (const file of files) {
      const source = readFileSync(file, 'utf8')
      for (const pattern of forbidden) expect(source, file + ' should not match ' + pattern).not.toMatch(pattern)
    }
  })
})

describe('CI workflow', () => {
  const ci = readRoot('.github/workflows/ci.yml')

  it('runs fixture build, tests, typechecks, dist verification and generated-artifact drift check', () => {
    expect(ci).toContain('npm ci')
    expect(ci).toContain('npm test')
    expect(ci).toContain('npm run typecheck')
    expect(ci).toContain('npm run build:fixture')
    expect(ci).toContain('node scripts/verify-astro-dist.mjs')
    expect(ci).toContain('gen:hero-fonts')
    expect(ci).toContain('24.5.0')
    expect(ci).not.toContain('22.17.1')
    expect(ci).not.toMatch(/\bnuxt\b|wrangler|cloudflare/i)
  })
})
