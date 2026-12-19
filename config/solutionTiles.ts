import type { PortalLocale } from '~/utils/portalLocale'

type Tile = {
  names: Record<PortalLocale, string>
  cover: string
  categories: string[]
  tone: 'green' | 'light' | 'dark' | 'scene'
  size?: 'tall' | 'wide'
  position?: string
}

// 行业 ID 与客户案例行业筛选对应，分类键与 product-taxonomy.json 对应。
export const presets = new Map<string, Tile>([
  ['roads', {
    names: { zh: '道路建设', en: 'Road Construction', ru: 'Дорожное строительство' },
    cover: '/images/solutions/roads.webp',
    categories: ['road-rollers', 'pavers', 'cold-planers', 'mixing-plants', 'excavators', 'bulldozers', 'motor-graders', 'loaders', 'specialty-trucks'],
    tone: 'green',
  }],
  ['warehousing', {
    names: { zh: '仓储物流', en: 'Warehousing & Logistics', ru: 'Складская логистика' },
    cover: '/images/solutions/warehousing.webp',
    categories: ['large-forklifts', 'small-forklifts', 'feeding-conveying', 'forklift-parts'],
    tone: 'scene', size: 'tall', position: '50% 50%',
  }],
  ['construction', {
    names: { zh: '建筑施工', en: 'Construction', ru: 'Строительство' },
    cover: '/images/solutions/construction.webp',
    categories: ['excavators', 'loaders', 'bulldozers', 'motor-graders', 'specialty-trucks'],
    tone: 'light',
  }],
  ['ports', {
    names: { zh: '港口码头', en: 'Ports & Terminals', ru: 'Порты и терминалы' },
    cover: '/images/solutions/ports.webp',
    categories: ['loaders', 'large-forklifts', 'specialty-trucks', 'feeding-conveying'],
    tone: 'scene', size: 'tall', position: '55% 50%',
  }],
  ['mining', {
    names: { zh: '矿山开采', en: 'Mining', ru: 'Горные работы' },
    cover: '/images/solutions/mining.webp',
    categories: ['drill-rigs', 'mining-trucks', 'excavators', 'loaders', 'crushing-screening', 'feeding-conveying', 'mineral-processing', 'mining-pumps'],
    tone: 'dark',
  }],
  ['agriculture', {
    names: { zh: '农林作业', en: 'Agriculture & Forestry', ru: 'Сельское и лесное хозяйство' },
    cover: '/images/solutions/agriculture.webp',
    categories: ['loaders', 'excavators', 'small-forklifts'],
    tone: 'light',
  }],
  ['manufacturing', {
    names: { zh: '工业制造', en: 'Industrial Manufacturing', ru: 'Промышленное производство' },
    cover: '/images/solutions/manufacturing.webp',
    categories: ['large-forklifts', 'small-forklifts', 'feeding-conveying', 'power-air'],
    tone: 'scene', size: 'tall', position: '50% 50%',
  }],
  ['parts', {
    names: { zh: '设备维修与配件供应', en: 'Parts & Maintenance', ru: 'Запчасти и обслуживание' },
    cover: '/images/solutions/parts.webp',
    categories: ['forklift-parts', 'attachments-accessories', 'tools-consumables'],
    tone: 'green', size: 'wide',
  }],
])

export function solutionTile(industries: string[] = []) {
  return presets.get(industries[0] ?? '')
}
