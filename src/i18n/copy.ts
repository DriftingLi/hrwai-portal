// 三语界面文案与品牌身份（纯文本，Astro 构建期与 Vue 运行时共用）。
import type { PortalLocale } from './locale'

export const productContact = { zh: '联系我们', en: 'Contact Us', ru: 'Связаться с нами' } as const

export const portalIdentity = {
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

export const newsCopy = {
  zh: {
    archiveDescription: '公司动态、行业新闻与产品资讯。',
    viewAll: '查看全部资讯', empty: '暂无已发布资讯。', unavailable: '资讯暂时无法加载。',
    sort: '资讯排序', latest: '最新资讯', popular: '热点资讯',
    pagination: '分页', previousPage: '上一页', nextPage: '下一页', page: (number: number) => '第 ' + number + ' 页',
    source: '来源：', views: (count: number) => '阅读 ' + count,
    copyLink: '复制链接', copied: '已复制', previousArticle: '上一篇', nextArticle: '下一篇',
    noNewer: '没有更新的文章了', noOlder: '没有更早的文章了', related: '相关资讯', noRelated: '暂无相关资讯',
    contents: '目录', articleContents: '文章目录', darkReading: '深色模式', imageViewer: '图片查看', previousImage: '上一张',
    nextImage: '下一张', enlargedImage: '图片放大查看', close: '关闭',
    documentError: '文档加载失败', documentRetry: '文件可能已被移除，或网络异常。请刷新重试。'
  },
  en: {
    archiveDescription: 'Company updates and industry news.',
    viewAll: 'View all news', empty: 'No news has been published yet.', unavailable: 'News is temporarily unavailable.',
    sort: 'Sort news', latest: 'Latest', popular: 'Most read',
    pagination: 'Pagination', previousPage: 'Previous', nextPage: 'Next', page: (number: number) => 'Page ' + number,
    source: 'Source:', views: (count: number) => count + (count === 1 ? ' view' : ' views'),
    copyLink: 'Copy link', copied: 'Link copied', previousArticle: 'Previous article', nextArticle: 'Next article',
    noNewer: 'No newer articles', noOlder: 'No older articles', related: 'Related news', noRelated: 'No related news',
    contents: 'Contents', articleContents: 'Article contents', darkReading: 'Dark mode', imageViewer: 'Image viewer', previousImage: 'Previous image',
    nextImage: 'Next image', enlargedImage: 'Enlarged article image', close: 'Close',
    documentError: 'Unable to load the document', documentRetry: 'Refresh the page to try again.'
  },
  ru: {
    archiveDescription: 'Новости компании, отрасли и техники.',
    viewAll: 'Все новости', empty: 'Пока нет опубликованных новостей.', unavailable: 'Новости временно недоступны.',
    sort: 'Сортировка новостей', latest: 'Последние', popular: 'Популярные',
    pagination: 'Страницы', previousPage: 'Назад', nextPage: 'Далее', page: (number: number) => 'Страница ' + number,
    source: 'Источник:', views: (count: number) => 'Просмотров: ' + count,
    copyLink: 'Скопировать ссылку', copied: 'Ссылка скопирована', previousArticle: 'Предыдущая статья', nextArticle: 'Следующая статья',
    noNewer: 'Более новых статей нет', noOlder: 'Более ранних статей нет', related: 'Похожие новости', noRelated: 'Похожих новостей нет',
    contents: 'Оглавление', articleContents: 'Оглавление статьи', darkReading: 'Тёмный режим', imageViewer: 'Просмотр изображений', previousImage: 'Предыдущее изображение',
    nextImage: 'Следующее изображение', enlargedImage: 'Увеличенное изображение', close: 'Закрыть',
    documentError: 'Не удалось загрузить документ', documentRetry: 'Обновите страницу и попробуйте снова.'
  }
} as const

/** 资讯归档与文章详情的界面文案 */
export function newsCopyWithLocale(locale: PortalLocale) {
  return newsCopy[locale]
}

export const productCatalogLabels = {
  zh: {
    categories: '产品分类', description: '按分类浏览叉车、配件、工程车辆和矿山设备。',
    empty: '该分类暂无产品。', loading: '正在加载产品…', unavailable: '暂时无法加载产品。', retry: '重试',
    search: '搜索产品', searchHint: '搜索分类、产品名称或型号', clearSearch: '清除',
    searchResults: '搜索结果', productResults: '匹配的产品', noResults: '没有找到匹配的分类或产品。',
    ownProducts: '本级产品', breadcrumb: '面包屑'
  },
  en: {
    categories: 'Product categories', description: 'Browse forklifts, parts, construction machinery and mining equipment by category.',
    empty: 'There are no products in this category yet.', loading: 'Loading products…', unavailable: 'Unable to load products.', retry: 'Try again',
    search: 'Search products', searchHint: 'Search by category, product name, or model', clearSearch: 'Clear',
    searchResults: 'Search results', productResults: 'Matching products', noResults: 'No matching categories or products.',
    ownProducts: 'Products in this category', breadcrumb: 'Breadcrumb'
  },
  ru: {
    categories: 'Категории продукции', description: 'Вилочные погрузчики, запчасти, строительная и горная техника по категориям.',
    empty: 'В этой категории пока нет товаров.', loading: 'Загрузка товаров…', unavailable: 'Не удалось загрузить товары.', retry: 'Повторить',
    search: 'Поиск продукции', searchHint: 'Категория, название или модель', clearSearch: 'Очистить',
    searchResults: 'Результаты поиска', productResults: 'Найденные товары', noResults: 'Подходящих категорий или товаров нет.',
    ownProducts: 'Товары этой категории', breadcrumb: 'Хлебные крошки'
  }
} as const

export function productCatalogCopyWithLocale(locale: PortalLocale) {
  return productCatalogLabels[locale]
}
