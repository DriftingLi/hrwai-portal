// @vitest-environment nuxt
import { describe, expect, it, vi } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import SectionStats from '~/components/home/SectionStats.vue'

vi.mock('~/api/portalProducts', () => ({
  usePortalProducts: () => ({
    counts: async () => ({ 'drill-rigs': 12, excavators: 5, 'forklift-parts': 6, 'mall-c151': 3 })
  })
}))

describe('SectionStats', () => {
  it('separates equipment and parts including models in nested categories', async () => {
    const stats = await mountSuspended(SectionStats, { route: '/zh' })
    const values = stats.findAll('.portal-stat__value').map((node) => node.text())
    expect(values).toEqual(['12', '17', '3', '9'])
    expect(stats.findAll('.portal-stat__label').map((node) => node.text())).toEqual([
      '设备类别', '设备型号', '配件类别', '配件型号'
    ])
    stats.unmount()
  })

  it('localizes the labels for English and Russian', async () => {
    const en = await mountSuspended(SectionStats, { route: '/en' })
    expect(en.findAll('.portal-stat__label').map((node) => node.text())).toEqual([
      'Equipment categories', 'Equipment models', 'Parts categories', 'Parts models'
    ])
    en.unmount()

    const ru = await mountSuspended(SectionStats, { route: '/ru' })
    expect(ru.findAll('.portal-stat__label').map((node) => node.text())).toEqual([
      'Категории техники', 'Модели техники', 'Категории запчастей', 'Модели запчастей'
    ])
    ru.unmount()
  })
})
