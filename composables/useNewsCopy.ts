import { usePortalLocale } from '~/composables/usePortalLocale'

const labels = {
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
}

export function useNewsCopy() {
  const { locale } = usePortalLocale()
  return computed(() => labels[locale.value])
}
