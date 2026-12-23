import { setup, $fetch } from '@nuxt/test-utils/e2e'
import { Window } from 'happy-dom'
import { describe, expect, it } from 'vitest'

const SITE_ORIGIN = 'https://www.hrwai.cn'
process.env.PORTAL_SITE_URL = SITE_ORIGIN

await setup({
  server: true,
  build: true,
  // Production deploys to Cloudflare Workers; SSR assertions run against Node.
  nuxtConfig: { nitro: { preset: 'node-server' } },
  env: { PORTAL_SITE_URL: SITE_ORIGIN }
})

type Locale = 'zh' | 'en' | 'ru'

const roots: Record<Locale, { prefix: string, label: string, catalogName: string }> = {
  zh: { prefix: '', label: '面包屑', catalogName: '产品' },
  en: { prefix: '/en', label: 'Breadcrumb', catalogName: 'Products' },
  ru: { prefix: '/ru', label: 'Хлебные крошки', catalogName: 'Продукция' }
}

// Explicit independent expectations: these are the names and links a visitor
// sees, not values derived from the component's BreadcrumbList builder.
const cases: Array<{ suffix: string, crumbHrefs: string[], names: Record<Locale, string[]> }> = [
  {
    suffix: '/products/mining/drill-rigs',
    crumbHrefs: ['/products/mining', '/products/mining/drill-rigs'],
    names: {
      zh: ['矿山设备', '钻机'],
      en: ['Mining Equipment', 'Drill Rigs'],
      ru: ['Горное оборудование', 'Буровые установки']
    }
  },
  {
    suffix: '/products/forklift-parts/mall-c60',
    crumbHrefs: ['/products/forklift-parts', '/products/forklift-parts/mall-c60'],
    names: {
      zh: ['叉车配件', '制动系统'],
      en: ['Forklift Parts', 'Braking Systems'],
      ru: ['Запчасти для вилочных погрузчиков', 'Тормозные системы']
    }
  },
  {
    suffix: '/products/forklift-parts/mall-c93',
    crumbHrefs: ['/products/forklift-parts', '/products/forklift-parts/mall-c60', '/products/forklift-parts/mall-c93'],
    names: {
      zh: ['叉车配件', '制动系统', '刹车片'],
      en: ['Forklift Parts', 'Braking Systems', 'Brake Pads'],
      ru: ['Запчасти для вилочных погрузчиков', 'Тормозные системы', 'Тормозные колодки дисковых тормозов']
    }
  },
  {
    suffix: '/products/large-forklifts/mall-c17',
    crumbHrefs: ['/products/large-forklifts', '/products/large-forklifts/mall-c10', '/products/large-forklifts/mall-c17'],
    names: {
      zh: ['大型叉车', '电动叉车（I）', '平衡重'],
      en: ['Large Forklifts', 'Electric Forklifts (I)', 'Counterbalance'],
      ru: ['Крупногабаритные вилочные погрузчики', 'Электропогрузчики (I)', 'С противовесом']
    }
  },
  {
    suffix: '/products/excavators/mall-c253',
    crumbHrefs: ['/products/excavators', '/products/excavators/mall-c253'],
    names: {
      zh: ['挖掘机', '燃油小挖'],
      en: ['Excavators', 'Diesel Mini Excavators'],
      ru: ['Экскаваторы', 'Дизельные мини-экскаваторы']
    }
  }
]

function readSsrPage(html: string, route: string) {
  const window = new Window({ url: SITE_ORIGIN + route })
  window.document.write(html)
  const scripts = [...window.document.querySelectorAll('script[type="application/ld+json"]')]
    .map(script => JSON.parse(script.textContent || ''))
  const nav = window.document.querySelector('nav.catalog-breadcrumb')
  const items = nav ? [...nav.querySelectorAll('ol > li')].map((item) => {
    const current = item.querySelector('[aria-current="page"]')
    const link = item.querySelector('a')
    return {
      name: (item.textContent || '').trim(),
      href: link?.getAttribute('href') ?? null,
      current: current?.textContent?.trim() ?? null
    }
  }) : []
  const result = {
    scripts,
    label: nav?.getAttribute('aria-label') ?? null,
    items
  }
  window.close()
  return result
}

describe('SSR BreadcrumbList for three-level catalog routes', () => {
  for (const testCase of cases) {
    for (const locale of ['zh', 'en', 'ru'] as const) {
      const root = roots[locale]
      const route = root.prefix + testCase.suffix
      it(`matches the visible breadcrumb on ${route}`, async () => {
        const html = await $fetch<string>(route, { responseType: 'text' })
        const page = readSsrPage(html, route)
        const expectedVisible = [
          { name: root.catalogName, href: root.prefix + '/products', current: null },
          ...testCase.crumbHrefs.map((href, index) => {
            const isCurrent = index === testCase.crumbHrefs.length - 1
            const name = testCase.names[locale][index]!
            return {
              name,
              href: isCurrent ? null : root.prefix + href,
              current: isCurrent ? name : null
            }
          })
        ]

        // The rendered nav is the source of truth for names, targets and aria-current.
        expect(page.label).toBe(root.label)
        expect(page.items).toEqual(expectedVisible)

        const lists = page.scripts.filter((value: { '@type'?: string }) => value['@type'] === 'BreadcrumbList')
        expect(lists).toHaveLength(1)
        const breadcrumb = lists[0]
        expect(breadcrumb['@context']).toBe('https://schema.org')
        // One schema entry per visible item, starting at the products directory root.
        // The current node's canonical URL is its item even though the visible span has no href.
        const canonicalItems = [
          new URL(expectedVisible[0]!.href!, SITE_ORIGIN).href,
          ...testCase.crumbHrefs.map(path => SITE_ORIGIN + root.prefix + path)
        ]
        expect(breadcrumb.itemListElement).toEqual(expectedVisible.map((visible, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          name: visible.name,
          item: canonicalItems[index]
        })))
        expect(breadcrumb.itemListElement).toHaveLength(expectedVisible.length)
        expect(breadcrumb.itemListElement.at(-1)!.item).toBe(SITE_ORIGIN + route)
        expect(breadcrumb.itemListElement.every((entry: { item: string }) => new URL(entry.item).origin === SITE_ORIGIN)).toBe(true)
      })
    }
  }
})
