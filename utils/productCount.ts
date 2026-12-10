import type { PortalLocale } from './portalLocale'

const russianPlural = new Intl.PluralRules('ru')
const russianCountLabels = { one: 'позиция', few: 'позиции', many: 'позиций', other: 'позиции' }

/** 产品数量后的单位文案；数字本身由调用方渲染。 */
export function productCountLabel(count: number, locale: PortalLocale): string {
  if (locale === 'zh') return '款设备'
  if (locale === 'en') return count === 1 ? 'listing' : 'listings'
  return russianCountLabels[russianPlural.select(count) as keyof typeof russianCountLabels]
}
