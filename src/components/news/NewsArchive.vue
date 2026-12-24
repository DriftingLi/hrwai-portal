<template>
  <div class="news-archive">
    <NewsTabs v-if="locale === 'zh'" :active-key="category || 'all'" />

    <nav class="sort-tabs" :aria-label="copy.sort">
      <a :href="archiveUrl(1, 'latest')" :aria-current="sort === 'latest' ? 'true' : 'false'" @click.prevent="go(1, 'latest')">
        {{ copy.latest }}
      </a>
      <a :href="archiveUrl(1, 'hot')" :aria-current="sort === 'hot' ? 'true' : 'false'" @click.prevent="go(1, 'hot')">
        {{ copy.popular }}
      </a>
    </nav>

    <div v-if="list.items.length" class="portal-news-grid">
      <NewsCard v-for="item in list.items" :key="item.content_id" :item="item" />
    </div>
    <p v-else class="portal-empty">
      {{ loadError ? copy.unavailable : copy.empty }}
    </p>

    <nav v-if="list.pages > 1" class="news-pagination" :aria-label="copy.pagination">
      <a v-if="list.page > 1" :href="archiveUrl(list.page - 1, sort)" aria-current="false" @click.prevent="go(list.page - 1, sort)">{{ copy.previousPage }}</a>
      <template v-for="(p, index) in pagination" :key="index">
        <span v-if="p === '…'" aria-hidden="true">…</span>
        <a
          v-else
          :href="archiveUrl(p, sort)"
          :aria-current="p === list.page ? 'page' : 'false'"
          :aria-label="copy.page(p)"
          @click.prevent="go(p, sort)"
        >{{ p }}</a>
      </template>
      <a v-if="list.page < list.pages" :href="archiveUrl(list.page + 1, sort)" aria-current="false" @click.prevent="go(list.page + 1, sort)">{{ copy.nextPage }}</a>
    </nav>
  </div>
</template>

<script setup lang="ts">
// 资讯归档（Vue island，client:load）：
// 默认页由构建期 props 输出完整静态 HTML；带 ?sort=hot / ?page=N 的查询态在浏览器读取
// /indexes/featured-<locale>.json（CDN 静态文件）过滤排序分页；不请求任何 /api 读接口。
import { computed, onMounted, onUnmounted, ref } from 'vue'
import type { FeaturedContent } from '../../content/featured'
import { newsCopyWithLocale } from '../../i18n/copy'
import type { PortalLocale } from '../../i18n/locale'
import {
  archiveHref,
  paginationItems,
  parseArchiveSearch,
  queryFeaturedArchive,
  type NewsArchiveState,
  type NewsSort
} from './archive-query'
import NewsCard from './NewsCard.vue'
import NewsTabs from './NewsTabs.vue'

const props = defineProps<{
  locale: PortalLocale
  category?: string
  initial: NewsArchiveState
  archivePath: string
}>()

const copy = computed(() => newsCopyWithLocale(props.locale))
const list = ref<NewsArchiveState>({ ...props.initial, items: [...props.initial.items] })
const loadError = ref(false)
const sort = computed(() => list.value.sort)
const pagination = computed(() => paginationItems(list.value.pages, list.value.page))
const categoryPath = computed(() => props.category ? props.archivePath + '/' + props.category : props.archivePath)

let loadedItems: FeaturedContent[] | null = null
let indexPromise: Promise<FeaturedContent[]> | null = null

function loadIndex(): Promise<FeaturedContent[]> {
  if (loadedItems) return Promise.resolve(loadedItems)
  if (!indexPromise) {
    indexPromise = (async () => {
      const response = await fetch('/indexes/featured-' + props.locale + '.json', { headers: { accept: 'application/json' } })
      if (!response.ok) throw new Error('Featured index request failed: ' + response.status)
      const payload = await response.json() as { items?: unknown }
      if (!payload || !Array.isArray(payload.items)) throw new Error('Invalid featured index')
      loadedItems = payload.items as FeaturedContent[]
      return loadedItems
    })().catch(error => {
      indexPromise = null
      throw error
    })
  }
  return indexPromise
}

function applyInitial() {
  list.value = { ...props.initial, items: [...props.initial.items] }
  loadError.value = false
}

async function applyQuery(query: { page: number; sort: NewsSort }) {
  if (query.page === 1 && query.sort === 'latest') {
    applyInitial()
    return
  }
  try {
    const items = await loadIndex()
    list.value = queryFeaturedArchive(items, {
      ...(props.locale === 'zh' && props.category ? { category: props.category } : {}),
      sort: query.sort,
      page: query.page
    })
    loadError.value = false
  } catch {
    loadError.value = true
    list.value = { items: [], page: query.page, pages: 0, total: 0, sort: query.sort }
  }
}

function archiveUrl(pageNumber: number, sortOrder: NewsSort) {
  return archiveHref(categoryPath.value, pageNumber, sortOrder)
}

function go(pageNumber: number, sortOrder: NewsSort) {
  const href = archiveUrl(pageNumber, sortOrder)
  const current = window.location.pathname + window.location.search
  if (current !== href) window.history.pushState(null, '', href)
  void applyQuery({ page: pageNumber, sort: sortOrder })
}

function onPopState() {
  void applyQuery(parseArchiveSearch(window.location.search))
}

onMounted(() => {
  const query = parseArchiveSearch(window.location.search)
  if (query.page !== 1 || query.sort !== 'latest') void applyQuery(query)
  window.addEventListener('popstate', onPopState)
})
onUnmounted(() => {
  window.removeEventListener('popstate', onPopState)
})
</script>

<style scoped>
.sort-tabs,
.news-pagination {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 20px;
  font-size: 14px;
}
.news-pagination {
  margin: 28px 0 0;
  align-items: center;
}
.sort-tabs a,
.news-pagination a {
  border: 1px solid var(--color-border);
  background: var(--color-bg-card);
  min-width: 38px;
  min-height: 40px;
  display: grid;
  place-items: center;
  padding: 5px 11px;
}
.sort-tabs a[aria-current="true"],
.news-pagination a[aria-current="page"] {
  border-color: var(--color-text-primary);
  background: var(--color-text-primary);
  color: white;
}
</style>