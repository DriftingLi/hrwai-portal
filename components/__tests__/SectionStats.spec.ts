// @vitest-environment nuxt
import { describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import SectionStats from '~/components/home/SectionStats.vue'
import { productCatalogCategories } from '~/config/productTaxonomy'
import { portalLocales } from '~/utils/portalLocale'

describe('SectionStats', () => {
  it('reports real category and language counts without inventing model numbers', async () => {
    const stats = await mountSuspended(SectionStats, { route: '/zh' })
    const values = stats.findAll('.portal-stat__value').map((node) => node.text())
    expect(values).toHaveLength(3)
    expect(values[0]).toBe(String(productCatalogCategories.length))
    expect(values[2]).toBe(String(portalLocales.length))
    // 型号数要么是真实合计，要么在接口失败时为破折号，不允许出现编造数字。
    expect(values[1]).toMatch(/^(\d+|—)$/)
    expect(stats.findAll('.portal-stat__label').map((node) => node.text())).toEqual([
      '设备类别', '设备型号', '服务语言'
    ])
    stats.unmount()
  })

  it('localizes the labels for English and Russian', async () => {
    const en = await mountSuspended(SectionStats, { route: '/en' })
    expect(en.findAll('.portal-stat__label').map((node) => node.text())).toEqual([
      'Equipment categories', 'Equipment models', 'Service languages'
    ])
    en.unmount()

    const ru = await mountSuspended(SectionStats, { route: '/ru' })
    expect(ru.findAll('.portal-stat__label').map((node) => node.text())).toEqual([
      'Категории техники', 'Модели техники', 'Языки обслуживания'
    ])
    ru.unmount()
  })
})
