import { type PortalLocale, archivePaths, homePaths, localeForPath, localeMetadata, productCatalogPaths } from '~/utils/portalLocale'

export const productContact = { zh: '联系我们', en: 'Contact Us', ru: 'Связаться с нами' }

const identity = {
  zh: {
    about: '关于我们',
    name: '工程车之家',
    brand: '和润天下 / 工程车之家',
    company: '和润天下（广州）人工智能科技有限公司',
    description: '浏览矿山与工程设备，了解公司动态与行业资讯。',
    products: '产品',
    featured: '资讯',
    contact: '联系我们'
  },
  en: {
    about: 'About us',
    name: 'Heavy Equipment Home',
    brand: 'HRWAI-TECH / Heavy Equipment Home',
    company: 'HRWAI (Guangzhou) Artificial Intelligence Technology Co., Ltd.',
    description: 'Explore mining and construction equipment, company updates, and industry news.',
    products: 'Products',
    featured: 'News',
    contact: 'Contact'
  },
  ru: {
    about: 'О нас',
    name: 'Центр спецтехники',
    brand: 'HRWAI-TECH / Центр спецтехники',
    company: 'HRWAI (Гуанчжоу), компания по технологиям искусственного интеллекта',
    description: 'Каталог горной и строительной техники с фотографиями и моделями.',
    products: 'Продукция',
    featured: 'Новости',
    contact: 'Контакты'
  }
} as const

export function usePortalLocale() {
  const route = useRoute()
  // 只在根路径使用协商语言，SSR 结果随 Nuxt payload 水合。
  const homeLocale = useState<PortalLocale>('home-locale', () => useRequestEvent()?.context.homeLocale ?? 'zh')
  const locale = computed(() => route.path === '/' && homeLocale.value
    ? homeLocale.value : localeForPath(route.path))
  return {
    locale,
    identity: computed(() => identity[locale.value]),
    homePath: computed(() => homePaths[locale.value]),
    archivePath: computed(() => archivePaths[locale.value]),
    catalogPath: computed(() => productCatalogPaths[locale.value]),
    metadata: computed(() => localeMetadata[locale.value])
  }
}
