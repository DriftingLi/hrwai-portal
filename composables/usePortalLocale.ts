import { archivePaths, homePaths, localeForPath, localeMetadata } from '~/utils/portalLocale'

const identity = {
  zh: {
    name: '工程车之家',
    brand: '和润天下/工程车之家',
    company: '和润天下（广州）人工智能科技有限公司',
    description: '浏览矿山与工程设备，了解公司动态与行业资讯。',
    products: '产品展示',
    featured: '内容精选',
    contact: '联系我们'
  },
  en: {
    name: 'Construction Equipment Hub',
    brand: 'HRWAI / Construction Equipment Hub',
    company: 'HRWAI (Guangzhou) Artificial Intelligence Technology Co., Ltd.',
    description: 'Explore mining and construction equipment, company updates, and industry news.',
    products: 'Equipment',
    featured: 'Featured News',
    contact: 'Contact'
  },
  ru: {
    name: 'Центр спецтехники',
    brand: 'HRWAI / Центр спецтехники',
    company: 'HRWAI (Гуанчжоу), компания по технологиям искусственного интеллекта',
    description: 'Каталог горной и строительной техники с фотографиями, моделями и производителями.',
    products: 'Каталог техники',
    featured: 'Избранные новости',
    contact: 'Контакты'
  }
} as const

export function usePortalLocale() {
  const route = useRoute()
  const locale = computed(() => localeForPath(route.path))
  return {
    locale,
    identity: computed(() => identity[locale.value]),
    homePath: computed(() => homePaths[locale.value]),
    archivePath: computed(() => archivePaths[locale.value]),
    metadata: computed(() => localeMetadata[locale.value])
  }
}
