// @vitest-environment happy-dom
import { mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import ProductCatalogPage from '../ProductCatalogPage.vue'
import PortalInquiryForm from '../../inquiry/PortalInquiryForm.vue'
import { INQUIRY_OPEN_EVENT } from '../../inquiry/events'
import { catalogRouteView } from '../views'
import { portalEmail, portalPhones, portalWhatsApp } from '../../inquiry/contacts'
import { fixtureContext } from './test-context'

afterEach(() => {
  vi.unstubAllGlobals()
  window.history.replaceState(null, '', '/')
})

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}

function mountIsland(props: unknown): VueWrapper<any> {
  return mount(ProductCatalogPage as any, { props: props as any, attachTo: document.body }) as any
}

it('renders nested category branches recursively on the catalog index', async () => {
  const ctx = await fixtureContext()
  const { view } = catalogRouteView(ctx, 'zh', { variant: 'index' })
  const page = mountIsland(view)
  try {
    const top = page.findAll('ul.catalog-cards:not(.catalog-branch-children) > li > a.catalog-card')
    expect(top.map(card => card.attributes('href'))).toEqual(['/products/large-forklifts/mall-c10', '/products/large-forklifts/mall-c9'])
    const nested = page.findAll('.catalog-branch-children a.catalog-card')
    expect(nested.map(card => card.attributes('href'))).toContain('/products/large-forklifts/mall-c17')
    expect(nested.map(card => card.attributes('href'))).toContain('/products/large-forklifts/mall-c19')
  } finally {
    page.unmount()
  }
})

it('lists subcategory cards instead of products on a category with children', async () => {
  const ctx = await fixtureContext()
  const { view } = catalogRouteView(ctx, 'zh', { variant: 'category', category: 'excavators' })
  const page = mountIsland(view)
  try {
    const cards = page.findAll('.catalog-card')
    expect(cards.map(card => card.attributes('href'))).toContain('/products/excavators/mall-c253')
    expect(cards).toHaveLength(11)
    const mini = cards.find(card => card.attributes('href') === '/products/excavators/mall-c253')!
    expect(mini.find('.catalog-card-count strong').text()).toBe('1')
    expect(mini.find('.catalog-card-name').text()).toBe('燃油小挖')
    expect(page.find('.model-card').exists()).toBe(false)
    expect(page.get('.catalog-sidebar a[aria-current="page"]').text()).toBe('挖掘机')
    expect(page.get('.catalog-section h2').text()).toBe('挖掘机')
  } finally {
    page.unmount()
  }
})

it('shows product cards on the deeper node page with breadcrumb and localized title', async () => {
  const cases = [
    ['zh', 'mall-c253', '燃油小挖', ['产品', '挖掘机'], '燃油小挖'],
    ['en', 'mall-c253', 'Diesel Mini Excavators', ['Products', 'Excavators'], 'Diesel Mini Excavators'],
    ['ru', 'mall-c253', 'Дизельные мини-экскаваторы', ['Продукция', 'Экскаваторы'], 'Дизельные мини-экскаваторы'],
  ] as const
  for (const [locale, node, heading, crumbs, leaf] of cases) {
    const ctx = await fixtureContext()
    const { view } = catalogRouteView(ctx, locale, { variant: 'node', primary: 'excavators', node })
    const page = mountIsland(view)
    try {
      expect(page.get('h1').text()).toBe(heading)
      expect(page.findAll('.catalog-breadcrumb a').map(link => link.text())).toEqual(crumbs)
      expect(page.get('.catalog-breadcrumb [aria-current="page"]').text()).toBe(leaf)
      expect(page.findAll('.model-card')).toHaveLength(1)
      expect(page.get('.model-card h3').text()).toBe(locale === 'zh' ? '小型液压挖掘机' : locale === 'en' ? 'Compact Hydraulic Excavator' : 'Компактный гидравлический экскаватор')
      expect(page.get('.model-card .model-image').attributes('href')).toBe((locale === 'zh' ? '' : `/${locale}`) + '/product/sy75c')
      expect(page.get('.catalog-sidebar a[aria-current="page"]').text()).toBe(locale === 'zh' ? '挖掘机' : locale === 'en' ? 'Excavators' : 'Экскаваторы')
    } finally {
      page.unmount()
    }
  }
})

it('opens the product inquiry dialog with channels and a nested follow-up form', async () => {
  const ctx = await fixtureContext()
  const { view } = catalogRouteView(ctx, 'zh', { variant: 'node', primary: 'excavators', node: 'mall-c253' })
  const page = mountIsland(view)
  try {
    expect(page.get('.model-card .inquiry-button').text()).toContain('联系我们')
    await page.get('.model-card .inquiry-button').trigger('click')
    const product = page.get<HTMLDialogElement>('dialog.inquiry-dialog')
    expect(product.element.open).toBe(true)
    expect(product.find('.product-photo').exists()).toBe(false)
    expect(product.find('.photo-picker').exists()).toBe(false)
    const channels = product.get('.inquiry-channels')
    expect(channels.findAll('a[href^="tel:"]').map(link => link.attributes('href'))).toEqual(portalPhones.map(phone => phone.href))
    expect(channels.get('a[href^="mailto:"]').attributes('href')).toBe('mailto:' + portalEmail)
    expect(channels.get(`a[href="${portalWhatsApp.href}"]`).text()).toBe(portalWhatsApp.displayNumber)
    expect(channels.get('img').attributes('src')).toBe(portalWhatsApp.qr)
    await product.get('button[aria-haspopup="dialog"]').trigger('click')
    const followUp = product.get<HTMLDialogElement>('dialog')
    expect(followUp.element.open).toBe(true)
    expect(followUp.get('input[name="contact"]').attributes('type')).toBe('tel')
    await followUp.get('button[aria-label="关闭"]').trigger('click')
    expect(followUp.element.open).toBe(false)
    expect(product.element.open).toBe(true)
  } finally {
    page.unmount()
  }
})

it('searches all categories and models from the static products index without any read API', async () => {
  const ctx = await fixtureContext()
  const fetchMock = vi.fn(async (_url: string) => jsonResponse({ products: ctx.snapshot.products, counts: {}, covers: {} }))
  vi.stubGlobal('fetch', fetchMock)
  const { view } = catalogRouteView(ctx, 'zh', { variant: 'index' })
  const page = mountIsland(view)
  try {
    const search = page.get<HTMLInputElement>('input[type="search"]')
    await search.setValue('  ｓｙ７５ｃ  ')
    await vi.waitFor(() => expect(page.get('[aria-label="搜索结果"]').find('.model-card').text()).toContain('SY75C'))
    expect(page.findAll('[aria-label="搜索结果"] .model-card')).toHaveLength(1)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(String(fetchMock.mock.calls[0]![0])).toBe('/indexes/products.json')
    await search.setValue('刹车片')
    await vi.waitFor(() => expect(page.find('[aria-label="搜索结果"] .category-results a').exists()).toBe(true))
    const category = page.get('[aria-label="搜索结果"] .category-results a')
    expect(category.text()).toContain('叉车配件 / 制动系统')
    expect(category.attributes('href')).toBe('/products/forklift-parts/mall-c93')
    await search.setValue('not-a-real-product')
    await vi.waitFor(() => expect(page.get('[aria-label="搜索结果"]').text()).toContain('没有找到'))
    expect(fetchMock).toHaveBeenCalledTimes(1)
    await page.get('.catalog-search button').trigger('click')
    expect((search.element as HTMLInputElement).value).toBe('')
    expect(document.activeElement).toBe(search.element)
  } finally {
    page.unmount()
  }
})

it('shows a retry state when the static index fails and recovers on retry', async () => {
  const ctx = await fixtureContext()
  const fetchMock = vi.fn(async (_url: string) => jsonResponse({ ok: false }, 500))
    .mockResolvedValueOnce(jsonResponse({ error: 'down' }, 503))
    .mockResolvedValueOnce(jsonResponse({ products: ctx.snapshot.products, counts: {}, covers: {} }))
  vi.stubGlobal('fetch', fetchMock)
  const { view } = catalogRouteView(ctx, 'zh', { variant: 'index' })
  const page = mountIsland(view)
  try {
    const search = page.get<HTMLInputElement>('input[type="search"]')
    await search.setValue('NTE240')
    await vi.waitFor(() => expect(page.get('[role="alert"]').text()).toContain('暂时无法加载产品'))
    await page.get('[role="alert"] .group-toggle').trigger('click')
    await vi.waitFor(() => expect(page.get('[aria-label="搜索结果"] .model-card').text()).toContain('电传动矿用自卸车'))
    expect(fetchMock).toHaveBeenCalledTimes(2)
  } finally {
    page.unmount()
  }
})

it('applies legacy ?category= on the client after load using the static index', async () => {
  const ctx = await fixtureContext()
  window.history.replaceState(null, '', '/products?category=excavators')
  const fetchMock = vi.fn(async (_url: string) => jsonResponse({ products: ctx.snapshot.products, counts: {}, covers: {} }))
  vi.stubGlobal('fetch', fetchMock)
  const { view } = catalogRouteView(ctx, 'zh', { variant: 'index' })
  const page = mountIsland(view)
  try {
    expect(page.get('.catalog-section h2').text()).toBe('大型叉车')
    await vi.waitFor(() => expect(page.get('.catalog-section h2').text()).toBe('挖掘机'))
    expect(page.findAll('.catalog-card').map(card => card.attributes('href'))).toContain('/products/excavators/mall-c253')
    const active = page.get('.catalog-sidebar a[aria-current="page"]')
    expect(active.text()).toBe('挖掘机')
    expect(String(fetchMock.mock.calls[0]![0])).toBe('/indexes/products.json')
  } finally {
    page.unmount()
  }
})

it('renders localized model names, models and links on a category list', async () => {
  const ctx = await fixtureContext()
  const { view } = catalogRouteView(ctx, 'en', { variant: 'node', primary: 'mining', node: 'drill-rigs' })
  const page = mountIsland(view)
  try {
    expect(page.get('h1').text()).toBe('Drill Rigs')
    expect(page.get('.model-card .model-meta').text()).toBe('ZGYX 420TA-1')
    expect(page.get('.model-card h3').text()).toBe('Surface DTH Drill Rig')
    expect(page.get('.model-card .more').text()).toBe('Learn More')
    expect(page.get('.model-card .more').attributes('href')).toBe('/en/product/zgyx-420ta-1')
    await page.get('.model-card .inquiry-button').trigger('click')
    expect(page.get<HTMLDialogElement>('dialog.inquiry-dialog').element.open).toBe(true)
    expect(page.get('dialog.inquiry-dialog .inquiry-product').text()).toContain('Surface DTH Drill Rig')
  } finally {
    page.unmount()
  }
})

it('opens the generic page inquiry dialog when the shell dispatches portal:open-inquiry', async () => {
  const ctx = await fixtureContext()
  const { view } = catalogRouteView(ctx, 'zh', { variant: 'index' })
  const page = mountIsland(view)
  try {
    const form = page.findComponent(PortalInquiryForm as any)
    const dialog = form.get<HTMLDialogElement>('dialog').element
    expect(dialog.open).toBe(false)
    window.dispatchEvent(new CustomEvent(INQUIRY_OPEN_EVENT))
    await nextTick()
    expect(dialog.open).toBe(true)
  } finally {
    page.unmount()
  }
})