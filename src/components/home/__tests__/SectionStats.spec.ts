// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest'
import { mount, type VueWrapper } from '@vue/test-utils'
import SectionStats from '../SectionStats.vue'

const counts = { 'drill-rigs': 12, excavators: 5, 'forklift-parts': 6, 'mall-c151': 3 }
let wrapper: VueWrapper | undefined
afterEach(() => { wrapper?.unmount(); wrapper = undefined })

describe('SectionStats', () => {
  it('separates equipment and parts including models in nested categories from build-time props', () => {
    wrapper = mount(SectionStats, { props: { locale: 'zh', counts } })
    expect(wrapper.findAll('.portal-stat__value').map(node => node.text())).toEqual(['12', '17', '3', '9'])
    expect(wrapper.findAll('.portal-stat__label').map(node => node.text())).toEqual([
      '设备类别', '设备型号', '配件类别', '配件型号'
    ])
    expect(wrapper.get('.section-stats__title').text()).toBe('我们能提供什么')
  })

  it('localizes the labels for English and Russian', () => {
    wrapper = mount(SectionStats, { props: { locale: 'en', counts } })
    expect(wrapper.findAll('.portal-stat__label').map(node => node.text())).toEqual([
      'Equipment categories', 'Equipment models', 'Parts categories', 'Parts models'
    ])
    wrapper.unmount()
    wrapper = mount(SectionStats, { props: { locale: 'ru', counts } })
    expect(wrapper.findAll('.portal-stat__label').map(node => node.text())).toEqual([
      'Категории техники', 'Модели техники', 'Категории запчастей', 'Модели запчастей'
    ])
  })
})