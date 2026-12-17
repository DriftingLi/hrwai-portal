import type { PortalLocale } from './portalLocale'
import type { PortalProduct, RichNode } from '~/api/portalProducts'
export type Kind = 'solution' | 'case'
export interface Story {
  code: string
  kind: Kind
  publishedAt: string
  models: PortalProduct[]
  media: Record<string, { video: boolean; duration: number; focus: number }>
  data: {
    slug: string
    type: string
    cover: string
    banner: string
    country: string
    quantity: string
    date: string
    gallery: string[]
    categories: string[]
    industries: string[]
    related: string[]
    blocks?: { id: string; type: string; layout: string; media: string[] }[]
    languages: Record<
      string,
      {
        title: string
        summary: string
        description: string
        seo: string
        overrides: Record<string, string>
        blocks: Record<string, { caption: string; doc?: RichNode }>
      }
    >
  }
}
export interface Stories {
  items: Story[]
  total: number
  filters: Record<string, string[]>
  industries: { id: string; names: Record<string, string> }[]
}
export const storyURL = (lang: PortalLocale, kind: Kind, slug = '') =>
  (lang === 'zh' ? '' : '/' + lang) + '/' + kind + 's' + (slug ? '/' + slug : '')
export const storyMedia = (id: string, file = 'thumb.jpg') =>
  '/api/portal/media/' + encodeURIComponent(id) + '/' + file
export function storyInfo(s: Story, lang: PortalLocale) {
  const zh = s.data.languages.zh!,
    local = s.data.languages[lang]
  return {
    title: local?.title || zh.title,
    summary: local?.summary || zh.summary,
    seo: local?.seo || zh.seo,
    description: local?.description || zh.description,
    media: (id: string) => local?.overrides?.[id] || id,
    block: (id: string) => ({
      doc: local?.blocks?.[id]?.doc || zh.blocks?.[id]?.doc,
      caption: local?.blocks?.[id]?.caption || zh.blocks?.[id]?.caption,
    }),
  }
}
export function storyLabels(lang: PortalLocale) {
  const tr = (zh: string, en: string, ru: string) => ({ zh, en, ru })[lang]
  return {
    solution: tr('行业解决方案', 'Solutions', 'Решения'),
    case: tr('客户案例', 'Customer Cases', 'Наши проекты'),
    delivery: tr('整机交付', 'Equipment delivery', 'Поставка техники'),
    parts: tr('配件供应', 'Spare parts', 'Запчасти'),
    application: tr('行业应用', 'Field applications', 'Применение'),
    more: tr('查看全部', 'View all', 'Смотреть все'),
    contact: tr('联系我们', 'Contact us', 'Связаться с нами'),
    all: tr('全部案例', 'All cases', 'Все проекты'),
    industry: tr('应用行业', 'Industry', 'Отрасль'),
    country: tr('国家地区', 'Country', 'Страна'),
    category: tr('产品分类', 'Equipment', 'Категория'),
    q: tr('搜索关键词', 'Search', 'Поиск'),
    reset: tr('重置', 'Reset', 'Сбросить'),
    filter: tr('筛选', 'Filters', 'Фильтры'),
    home: tr('首页', 'Home', 'Главная'),
    empty: tr('暂无匹配内容', 'No matches', 'Ничего не найдено'),
    date: tr('交付时间', 'Delivery date', 'Дата поставки'),
    quantity: tr('数量', 'Quantity', 'Количество'),
    intro: tr(
      '按作业环境选择设备与配件',
      'Find equipment and parts for your working conditions',
      'Подберите технику и запчасти для ваших условий работы',
    ),
    record: tr('项目现场与交付记录', 'Field projects and deliveries', 'Проекты и поставки'),
    products: tr('相关产品', 'Related products', 'Связанная техника'),
    retry: tr('重新加载', 'Retry', 'Повторить'),
  }
}
export function storyType(key: string, locale: PortalLocale) {
  return storyLabels(locale)[key as 'delivery' | 'parts' | 'application'] || ''
}
export function countryName(key: string, locale: PortalLocale) {
  return /^[A-Z]{2}$/.test(key) ? new Intl.DisplayNames([locale], { type: 'region' }).of(key) : ''
}
