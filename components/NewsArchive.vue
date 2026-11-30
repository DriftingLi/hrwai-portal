<template>
  <div class="news-archive">
    <NewsTabs v-if="locale === 'zh'" :active-key="category || 'all'" />

    <nav class="sort-tabs" :aria-label="copy.sort">
      <NuxtLink :to="archiveUrl(1, 'latest')" :aria-current-value="sort === 'latest' ? 'true' : 'false'">
        {{ copy.latest }}
      </NuxtLink>
      <NuxtLink :to="archiveUrl(1, 'hot')" :aria-current-value="sort === 'hot' ? 'true' : 'false'">
        {{ copy.popular }}
      </NuxtLink>
    </nav>

    <div v-if="list.items.length" class="portal-news-grid">
      <NewsCard v-for="item in list.items" :key="item.content_id" :item="item" />
    </div>
    <p v-else class="portal-empty">
      {{ loadError ? copy.unavailable : copy.empty }}
    </p>

    <nav v-if="list.pages > 1" class="news-pagination" :aria-label="copy.pagination">
      <NuxtLink v-if="page > 1" :to="archiveUrl(page - 1, sort)" aria-current-value="false">{{ copy.previousPage }}</NuxtLink>
      <template v-for="(p, index) in paginationItems" :key="index">
        <span v-if="p === '…'" aria-hidden="true">…</span>
        <NuxtLink
          v-else
          :to="archiveUrl(p, sort)"
          :aria-current-value="p === page ? 'page' : 'false'"
          :aria-label="copy.page(p)"
        >{{ p }}</NuxtLink>
      </template>
      <NuxtLink v-if="page < list.pages" :to="archiveUrl(page + 1, sort)" aria-current-value="false">{{ copy.nextPage }}</NuxtLink>
    </nav>
  </div>
</template>

<script setup lang="ts">
import { useFeaturedApi } from '~/composables/useFeaturedApi'
import { useNewsCopy } from '~/composables/useNewsCopy'
import { usePortalLocale } from '~/composables/usePortalLocale'

type Sort = 'latest' | 'hot'
const props = defineProps<{ category?: string }>()

const route = useRoute()
const { archivePath, locale } = usePortalLocale()
const copy = useNewsCopy()
const { getPublicList } = useFeaturedApi()

const category = computed(() => locale.value === 'zh' ? props.category : undefined)
const page = computed(() => {
  const value = Number(route.query.page)
  return Number.isSafeInteger(value) && value > 0 ? value : 1
})
const sort = computed<Sort>(() => route.query.sort === 'hot' ? 'hot' : 'latest')

const { data: list, error: loadError } = await useAsyncData(
  () => ['news-list', locale.value, category.value ?? 'all', page.value, sort.value].join('-'),
  () => getPublicList({
    page: page.value,
    page_size: 9,
    language: locale.value,
    sort: sort.value,
    ...(category.value ? { category: category.value } : {})
  }),
  { default: () => ({ items: [], page: 1, pages: 1, total: 0 }) }
)

const paginationItems = computed<(number | '…')[]>(() => {
  const total = list.value.pages
  const current = page.value
  if (total <= 7) return Array.from({ length: total }, (_, index) => index + 1)
  if (current <= 4) return [1, 2, 3, 4, 5, '…', total]
  if (current >= total - 3) return [1, '…', total - 4, total - 3, total - 2, total - 1, total]
  return [1, '…', current - 1, current, current + 1, '…', total]
})

function archiveUrl(pageNumber: number, sortOrder: Sort) {
  return {
    path: category.value ? archivePath.value + '/' + category.value : archivePath.value,
    query: {
      ...(sortOrder === 'hot' ? { sort: 'hot' } : {}),
      ...(pageNumber > 1 ? { page: String(pageNumber) } : {})
    }
  }
}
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
