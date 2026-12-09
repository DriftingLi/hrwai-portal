<template>
  <div class="portal-shell catalog-page">
    <div class="catalog-heading">
      <h1>{{ title }}</h1>
      <form class="catalog-search" role="search" :aria-label="copy.search" @submit.prevent>
        <input
          ref="searchInput" v-model="query" type="search" :aria-label="copy.search"
          :placeholder="copy.searchHint" autocomplete="off" maxlength="120"
        />
        <button v-if="query" type="button" @click="clearSearch">{{ copy.clearSearch }}</button>
      </form>
    </div>

    <div class="catalog-layout">
      <nav class="catalog-sidebar" :aria-label="copy.categories">
        <ul>
          <li v-for="category in productCatalogCategories" :key="category.key">
            <button
              type="button"
              :aria-current="!searching && category.key === active.key"
              @click="openCategory(category)"
            >
              {{ name(category) }}
            </button>
          </li>
        </ul>
      </nav>

      <div v-if="searching" class="catalog-sections" :aria-label="copy.searchResults" role="region">
        <section v-if="matchedCategories.length" class="catalog-section">
          <h2>{{ copy.categories }}</h2>
          <ul class="category-results">
            <li v-for="entry in matchedCategories" :key="entry.category.key">
              <button type="button" @click="openCategoryResult(entry.category)">
                <span>{{ name(entry.category) }}</span>
                <small v-if="entry.breadcrumb">{{ entry.breadcrumb }}</small>
              </button>
            </li>
          </ul>
        </section>
        <section v-if="matchedModels.length" class="catalog-section">
          <h2>{{ copy.productResults }}</h2>
          <ProductCatalogModels :models="matchedModels" :locale="locale" />
        </section>
        <div v-if="searchError" class="catalog-section" role="alert">
          {{ copy.unavailable }}
          <button type="button" class="group-toggle" @click="loadSearch()">{{ copy.retry }}</button>
        </div>
        <p v-else-if="searchStatus !== 'success'" class="catalog-section" role="status">{{ copy.loading }}</p>
        <p v-else-if="!matchedCategories.length && !matchedModels.length" class="catalog-section" role="status">{{ copy.noResults }}</p>
      </div>

      <div v-else ref="catalogRegion" class="catalog-sections" :aria-label="name(active)" role="region" tabindex="-1">
        <div v-if="catalogError" class="catalog-section" role="alert">
          {{ copy.unavailable }}
          <button type="button" class="group-toggle" @click="refresh()">{{ copy.retry }}</button>
        </div>
        <p v-else-if="status === 'pending'" role="status">{{ copy.loading }}</p>

        <section v-for="section in sections" :key="section.key" class="catalog-section">
          <h2 v-if="section.key === active.key || (section.children.length && !data.models[section.key]?.length)">
            {{ name(section) }}
          </h2>
          <h2 v-else>
            <button
              type="button"
              class="group-toggle"
              :aria-expanded="expanded.includes(section.key)"
              @click="selectBranch(section.key)"
            >
              {{ name(section) }}
              <span class="catalog-arrow" aria-hidden="true">{{ expanded.includes(section.key) ? '−' : '+' }}</span>
            </button>
          </h2>
          <CatalogBranches
            v-if="section.children.length"
            :nodes="section.children" :expanded="expanded" :locale="locale" :thumbnail="thumbnail"
            :fallback="fallback"
            @select="selectBranch"
          >
            <template #default="{ category }">
              <ProductCatalogModels v-if="data.models[category.key]?.length" :models="data.models[category.key]!" :locale="locale" />
              <p v-else-if="!category.children.length && status === 'success'" class="equipment-empty">{{ copy.empty }}</p>
            </template>
          </CatalogBranches>
          <ProductCatalogModels
            v-if="(section.key === active.key || expanded.includes(section.key)) && data.models[section.key]?.length"
            :models="data.models[section.key]!" :locale="locale"
          />
          <p
            v-else-if="(section.key === active.key || expanded.includes(section.key)) && !section.children.length && status === 'success'"
            class="equipment-empty"
          >
            {{ copy.empty }}
          </p>
        </section>

        <ProductCatalogModels
          v-if="hasCategoryGroups && data.models[active.key]?.length"
          :models="data.models[active.key]!" :locale="locale"
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { usePortalProducts, type PortalProduct } from '~/api/portalProducts'
import CatalogBranches from '~/components/ProductCategoryBranches.vue'
import { equipmentCategories, equipmentImage, isEquipmentCategory } from '~/config/equipment'
import {
  productCatalogCategories, productCategories, productCategoryContains, productCategoryName, productCategoryTrail,
  productCategoryTree, productGroups, type ProductCategory
} from '~/config/productTaxonomy'
import { usePortalAlternates } from '~/composables/usePortalAlternates'
import { usePortalLocale } from '~/composables/usePortalLocale'
import { useSiteLinks } from '~/composables/useSiteLinks'
import { productCatalogPaths } from '~/utils/portalLocale'

const route = useRoute()
const { catalogPath, identity, locale } = usePortalLocale()
const { site } = useSiteLinks()
const catalog = usePortalProducts()

const legacyGroup = String(route.params.group ?? '')
const legacyCategory = String(route.params.category ?? '')
if ((legacyGroup && !productGroups.some(group => group.key === legacyGroup)) ||
    (legacyCategory && !isEquipmentCategory(legacyCategory))) {
  throw createError({ statusCode: 404, statusMessage: 'Equipment category not found' })
}

const entry = computed(() => {
  const filter = route.query.category
  const legacyScope = legacyGroup || legacyCategory
  const requested = typeof filter === 'string' && (!legacyScope || productCategoryContains(legacyScope, filter))
    ? filter
    : legacyScope
  const primary = productCatalogCategories.find(category => productCategoryContains(category.key, requested))
    ?? productCatalogCategories.find(category => productCategoryContains(legacyGroup, category.key))
    ?? productCatalogCategories[0]!
  return {
    primary,
    branch: requested !== primary.key && productCategoryContains(primary.key, requested) ? requested : ''
  }
})
const active = ref(entry.value.primary)
const selected = ref(entry.value.branch)
const query = ref('')
const searchInput = ref<HTMLInputElement>()
const catalogRegion = ref<HTMLElement>()
const terms = computed(() => normalize(query.value).trim().split(/\s+/).filter(Boolean))
const searching = computed(() => terms.value.length > 0)

watch(entry, ({ primary, branch }) => {
  active.value = primary
  selected.value = branch
})

const expanded = computed(() => productCategoryTrail(selected.value).map(category => category.key))
const children = computed(() => productCategoryTree(active.value.key))
const hasCategoryGroups = computed(() => children.value.some(category => category.children.length))
const sections = computed(() => hasCategoryGroups.value ? children.value : [{ ...active.value, children: children.value }])
const fallback = computed(() => isEquipmentCategory(active.value.key) ? active.value.key : undefined)

const labels = {
  zh: { categories: '产品分类', description: '按分类浏览叉车、配件、工程车辆和矿山设备。',
    empty: '该分类暂无产品。', loading: '正在加载产品…', unavailable: '暂时无法加载产品。', retry: '重试',
    search: '搜索产品', searchHint: '搜索分类、产品名称或型号', clearSearch: '清除',
    searchResults: '搜索结果', productResults: '匹配的产品', noResults: '没有找到匹配的分类或产品。' },
  en: { categories: 'Equipment categories', description: 'Browse forklifts, parts, construction machinery and mining equipment by category.',
    empty: 'There are no products in this category yet.', loading: 'Loading products…', unavailable: 'Unable to load products.', retry: 'Try again',
    search: 'Search products', searchHint: 'Search by category, product name, or model', clearSearch: 'Clear',
    searchResults: 'Search results', productResults: 'Matching products', noResults: 'No matching categories or products.' },
  ru: { categories: 'Категории техники', description: 'Вилочные погрузчики, запчасти, строительная и горная техника по категориям.',
    empty: 'В этой категории пока нет товаров.', loading: 'Загрузка товаров…', unavailable: 'Не удалось загрузить товары.', retry: 'Повторить',
    search: 'Поиск техники', searchHint: 'Категория, название или модель', clearSearch: 'Очистить',
    searchResults: 'Результаты поиска', productResults: 'Найденная техника', noResults: 'Подходящих категорий или товаров нет.' }
}
const copy = computed(() => labels[locale.value])
const title = computed(() => identity.value.products)

usePortalAlternates(productCatalogPaths, productCatalogPaths.zh)
useSeoMeta({
  title,
  description: () => copy.value.description,
  ogTitle: title,
  ogDescription: () => copy.value.description,
  ogUrl: () => site(catalogPath.value),
  ogType: 'website'
})

function name(category: ProductCategory) {
  return productCategoryName(category, locale.value)
}

function openCategory(category: ProductCategory) {
  query.value = ''
  const primary = productCatalogCategories.find(parent => productCategoryContains(parent.key, category.key))
  if (!primary) return
  active.value = primary
  selected.value = category.key === primary.key ? '' : category.key
}

async function openCategoryResult(category: ProductCategory) {
  openCategory(category)
  await nextTick()
  catalogRegion.value?.focus()
}

function clearSearch() {
  query.value = ''
  searchInput.value?.focus()
}

function selectBranch(key: string) {
  selected.value = expanded.value.includes(key) ? productCategoryTrail(key).at(-2)?.key ?? '' : key
}

function emptyData(scope = '') {
  return { scope, thumbnails: {} as Record<string, string>, models: {} as Record<string, PortalProduct[]> }
}

const { data: listings, error: catalogError, status, refresh } = await useLazyAsyncData(
  () => 'portal-catalog-' + active.value.key,
  async () => {
    const scope = active.value.key
    const result = emptyData(scope)
    for (const item of await catalog.list(scope)) {
      (result.models[item.category] ??= []).push(item)
      if (!item.image) continue
      for (const { key } of productCategoryTrail(item.category)) result.thumbnails[key] ??= item.image
    }
    return result
  },
  { default: emptyData }
)

const data = computed(() => listings.value.scope === active.value.key ? listings.value : emptyData())

const { data: searchModels, status: searchStatus, error: searchError, execute: loadSearch } = useLazyAsyncData(
  'portal-catalog-search', () => catalog.list(), { server: false, immediate: false, default: () => [], dedupe: 'defer' }
)

watch(searching, enabled => {
  if (enabled) void loadSearch()
})

function normalize(value: string) {
  return value.normalize('NFKC').toLowerCase()
}

function matchesSearch(value: string) {
  const text = normalize(value)
  return terms.value.every(term => text.includes(term))
}

const categoryIndex = computed(() => {
  const index = new Map<string, { category: ProductCategory, breadcrumb: string, keywords: string }>()
  for (const category of productCategories) {
    const trail = productCategoryTrail(category.key)
    const start = trail.findIndex(node => productCatalogCategories.some(primary => primary.key === node.key))
    if (start === -1) continue
    const path = trail.slice(start, -1).map(name)
    index.set(category.key, {
      category,
      breadcrumb: path.join(' / '),
      keywords: [...path, name(category), locale.value === 'zh' ? category.mall_name : ''].join(' ')
    })
  }
  return index
})

const matchedCategories = computed(() => searching.value
  ? [...categoryIndex.value.values()].filter(entry => matchesSearch(name(entry.category)) ||
      (locale.value === 'zh' && matchesSearch(entry.category.mall_name ?? '')))
  : [])

const matchedModels = computed(() => searching.value
  ? searchModels.value.filter(item => {
      const models = [item.model, ...Object.values(item.model_i18n ?? {})]
      return matchesSearch([
        ...Object.values(item.name), ...models, ...models.map(model => model?.replace(/[\s-]+/g, '')),
        categoryIndex.value.get(item.category)?.keywords
      ].join(' '))
    })
  : [])

function thumbnail(key: string) {
  const cover = isEquipmentCategory(key) ? equipmentCategories[key].cover : null
  return data.value.thumbnails[key] ?? (cover ? equipmentImage(cover) : undefined)
}
</script>

<style scoped>
.catalog-page {
  padding-block: clamp(24px, 4.6vw, 64px);
}

.catalog-heading {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px 20px;
  margin-bottom: clamp(16px, 3vw, 36px);
}

.catalog-page h1 {
  font-size: clamp(28px, 4vw, 52px);
}

.catalog-search {
  display: flex;
  flex: 0 1 420px;
  min-width: 0;
  border: 1px solid var(--color-border);
  border-radius: 6px;
  background: var(--color-bg-card);
}

.catalog-search:focus-within {
  outline: 2px solid var(--color-primary-600);
  outline-offset: 2px;
}

.catalog-search input,
.catalog-search button,
.catalog-sections[tabindex] {
  scroll-margin-top: calc(var(--header-height) + 46px);
}

.catalog-search input {
  flex: 1;
  min-width: 0;
  min-height: 44px;
  padding: 8px 12px;
  border: 0;
  border-radius: inherit;
  background: transparent;
  color: inherit;
  font: inherit;
}

.catalog-search input:focus-visible {
  outline: none;
}

.catalog-search input::-webkit-search-cancel-button {
  display: none;
}

.catalog-search button,
.category-results button {
  border: 0;
  background: transparent;
  color: var(--color-primary-700);
  font: inherit;
  cursor: pointer;
}

.catalog-search button {
  padding-inline: 12px;
}

.category-results {
  margin-top: 8px;
  list-style: none;
}

.category-results li + li {
  border-top: 1px solid var(--color-border-light);
}

.category-results button {
  display: grid;
  width: 100%;
  min-height: 44px;
  align-content: center;
  padding: 6px 4px;
  overflow-wrap: anywhere;
  text-align: start;
}

.category-results small {
  color: var(--color-text-secondary);
}

.category-results button:hover {
  background: var(--surface-card-alt);
}

.catalog-layout {
  display: grid;
  grid-template-columns: minmax(0, 236px) minmax(0, 1fr);
  gap: clamp(14px, 2vw, 30px);
  align-items: start;
}

.catalog-sidebar {
  position: sticky;
  top: calc(var(--header-height) + 14px);
  max-height: calc(100dvh - var(--header-height) - 28px);
  overflow-y: auto;
  background: var(--color-bg-card);
  border: 1px solid var(--color-border-light);
  border-radius: 12px;
}

.catalog-sidebar ul {
  list-style: none;
}

.catalog-sidebar li + li {
  border-top: 1px solid var(--color-border-light);
}

.catalog-sidebar button {
  width: 100%;
  border: 0;
  background: transparent;
  font: inherit;
  text-align: start;
  cursor: pointer;
  display: flex;
  align-items: center;
  min-height: 48px;
  padding: 10px 14px;
  border-inline-start: 3px solid transparent;
  color: var(--color-text-secondary);
  font-size: 14px;
  line-height: 1.35;
  overflow-wrap: anywhere;
}

.catalog-sidebar button:hover {
  color: var(--color-primary-700);
  background: var(--surface-card-alt);
}

.catalog-sidebar button[aria-current="true"] {
  border-inline-start-color: var(--color-primary-600);
  color: var(--color-primary-700);
  background: var(--color-primary-50);
  font-weight: 700;
}

.catalog-sidebar button:focus-visible {
  outline-offset: -4px;
}

.catalog-sections {
  display: grid;
  gap: clamp(10px, 1.6vw, 20px);
}

.catalog-section {
  min-width: 0;
  padding: clamp(12px, 2.4vw, 28px);
  border: 1px solid var(--color-border-light);
  border-radius: 12px;
  background: var(--color-bg-card);
}

.catalog-section h2 {
  font-size: clamp(16px, 2.1vw, 25px);
  overflow-wrap: anywhere;
}

.group-toggle {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  gap: 0.5em;
  border: 0;
  padding: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: start;
  cursor: pointer;
}

.catalog-arrow {
  color: var(--color-primary-700);
  font-size: 1.35em;
  line-height: 1;
}

.equipment-empty {
  margin-top: 12px;
  color: var(--color-text-secondary);
}

@media (max-width: 760px) {
  .catalog-layout {
    grid-template-columns: clamp(94px, 26vw, 160px) minmax(0, 1fr);
    gap: 8px;
  }

  .catalog-sidebar {
    top: calc(var(--header-height) + 46px);
    max-height: calc(100dvh - var(--header-height) - 60px);
  }

  .catalog-sidebar button {
    padding-inline: 7px;
    font-size: 13px;
  }
}
</style>
