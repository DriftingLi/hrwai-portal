<template>
  <ProductCatalogLayout :active="activeKeyState" :locale="locale" :label="copy.categories">
    <template #heading>
      <template v-if="variant === 'node'">
        <div class="catalog-heading">
          <h1>{{ titleState }}</h1>
        </div>
        <nav class="catalog-breadcrumb" :aria-label="copy.breadcrumb">
          <ol>
            <li v-for="crumb in breadcrumbs.slice(1)" :key="crumb.path">
              <span v-if="crumb.path === paths[locale]" aria-current="page">{{ crumb.name }}</span>
              <a v-else :href="crumb.path">{{ crumb.name }}</a>
            </li>
          </ol>
        </nav>
      </template>
      <div v-else class="catalog-heading">
        <h1>{{ titleState }}</h1>
        <form class="catalog-search" role="search" :aria-label="copy.search" @submit.prevent>
          <input
            ref="searchInput" v-model="query" type="search" :aria-label="copy.search"
            :placeholder="copy.searchHint" autocomplete="off" maxlength="120"
          />
          <button v-if="query" type="button" @click="clearSearch">{{ copy.clearSearch }}</button>
        </form>
      </div>
    </template>

    <div v-if="searching && variant !== 'node'" :aria-label="copy.searchResults" role="region">
      <section v-if="matchedCategories.length" class="catalog-section">
        <h2>{{ copy.categories }}</h2>
        <ul class="category-results">
          <li v-for="entry in matchedCategories" :key="entry.category.key">
            <a :href="productCategoryHref(locale, entry.category.key)">
              <span>{{ name(entry.category) }}</span>
              <small v-if="entry.breadcrumb">{{ entry.breadcrumb }}</small>
            </a>
          </li>
        </ul>
      </section>
      <section v-if="matchedModels.length" class="catalog-section">
        <h2>{{ copy.productResults }}</h2>
        <ProductCatalogModels :models="matchedModels" :locale="locale" />
      </section>
      <div v-if="indexStatus === 'error'" class="catalog-section" role="alert">
        {{ copy.unavailable }}
        <button type="button" class="group-toggle" @click="loadSearch()">{{ copy.retry }}</button>
      </div>
      <p v-else-if="indexStatus !== 'success'" class="catalog-section" role="status">{{ copy.loading }}</p>
      <p v-else-if="!matchedCategories.length && !matchedModels.length" class="catalog-section" role="status">{{ copy.noResults }}</p>
    </div>

    <template v-else-if="variant === 'node'">
      <section v-if="childrenState.length" class="catalog-section" :class="{ 'catalog-section--grouped': childrenState.some(child => child.children.length) }">
        <h2>{{ titleState }}</h2>
        <ProductCatalogCards
          :nodes="childrenState" :primary="activeKeyState" :locale="locale" :counts="countsState" :thumbnails="thumbnailsState"
        />
      </section>
      <section v-if="ownModelsState.length" class="catalog-section">
        <h2 v-if="childrenState.length">{{ copy.ownProducts }}</h2>
        <ProductCatalogModels :models="ownModelsState" :locale="locale" />
      </section>
      <p v-if="!childrenState.length && !ownModelsState.length" class="catalog-section equipment-empty">{{ copy.empty }}</p>
    </template>

    <section v-else class="catalog-section" :class="{ 'catalog-section--grouped': childrenState.some(node => node.children.length) }">
      <h2>{{ sectionName }}</h2>
      <ProductCatalogCards
        v-if="childrenState.length"
        :nodes="childrenState" :primary="activeKeyState" :locale="locale" :counts="countsState" :thumbnails="thumbnailsState"
      />
      <ProductCatalogModels v-if="ownModelsState.length" :models="ownModelsState" :locale="locale" />
      <p v-if="!childrenState.length && !ownModelsState.length" class="equipment-empty">{{ copy.empty }}</p>
    </section>
  </ProductCatalogLayout>
  <PortalInquiryForm :locale="locale" button-only dialog-only />
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import ProductCatalogCards from './CatalogCategoryCards.vue'
import ProductCatalogLayout from './ProductCatalogLayout.vue'
import ProductCatalogModels from './ProductCatalogModels.vue'
import PortalInquiryForm from '../inquiry/PortalInquiryForm.vue'
import { productCategoryHref } from '../../catalog/helpers'
import {
  productCategory, productCategoryName, productCategoryTree,
  type ProductCategory
} from '../../catalog/taxonomy'
import type { PortalProduct } from '../../catalog/types'
import { productNodePath } from '../../i18n/locale'
import { buildCatalogScope, fetchProductsIndex } from './catalog-index'
import { resolveCatalogQuery } from './catalog-query'
import {
  buildCategorySearchIndex, matchCategories, matchProductModels, tokenizeSearch
} from './catalog-search'
import type { ProductCatalogView } from './views'

const props = withDefaults(defineProps<ProductCatalogView & { indexUrl?: string }>(), { indexUrl: '/indexes/products.json' })

const activeState = ref<ProductCategory>(props.active)
const activeKeyState = ref(props.activeKey)
const titleState = ref(props.title)
const childrenState = ref<ProductCategoryNode[]>(props.children)
const ownModelsState = ref<PortalProduct[]>(props.ownModels)
const countsState = ref<Record<string, number>>(props.counts)
const thumbnailsState = ref<Record<string, string>>(props.thumbnails)

const sectionName = computed(() => props.variant === 'node' ? titleState.value : productCategoryName(activeState.value, props.locale))

const query = ref('')
const searchInput = ref<HTMLInputElement | null>(null)
const terms = computed(() => tokenizeSearch(query.value))
const searching = computed(() => terms.value.length > 0)

const indexStatus = ref<'idle' | 'loading' | 'success' | 'error'>('idle')
const indexProducts = ref<PortalProduct[]>([])
let indexRequest: Promise<void> | null = null
const categoryIndex = computed(() => buildCategorySearchIndex(props.locale))
const matchedCategories = computed(() => searching.value ? matchCategories(categoryIndex.value, terms.value, props.locale) : [])
const matchedModels = computed(() => searching.value && indexStatus.value === 'success'
  ? matchProductModels(indexProducts.value, terms.value, categoryIndex.value, props.locale)
  : [])

function loadSearch(): Promise<void> {
  if (indexStatus.value === 'success') return Promise.resolve()
  if (indexRequest) return indexRequest
  indexStatus.value = 'loading'
  indexRequest = fetchProductsIndex(props.indexUrl).then(payload => {
    indexProducts.value = payload.products
    indexStatus.value = 'success'
  }).catch(() => {
    indexStatus.value = 'error'
  }).finally(() => {
    indexRequest = null
  })
  return indexRequest
}

watch(searching, enabled => {
  if (enabled) void loadSearch()
})

function name(category: ProductCategory) {
  return productCategoryName(category, props.locale)
}

function clearSearch() {
  query.value = ''
  searchInput.value?.focus()
}

function applyScope(primary: ProductCategory, products: PortalProduct[]) {
  const scope = buildCatalogScope(products, primary.key)
  activeState.value = primary
  activeKeyState.value = primary.key
  childrenState.value = productCategoryTree(primary.key)
  ownModelsState.value = scope.models[primary.key] ?? []
  countsState.value = scope.counts
  thumbnailsState.value = scope.thumbnails
  if (props.variant === 'group') titleState.value = name(primary)
}

function applyLegacyQuery() {
  if (props.variant === 'node') return
  const filter = new URLSearchParams(window.location.search).get('category')
  // 旧路径（如 /products/drill-rigs 或 /products/group/parts-tools?category=...）与 ?category= 都按旧 entry 语义解析：
  // branch 非空时跳转到深层节点页；指向同 scope 内其它一级分类时用静态产品索引切换当前展示的 scope。
  const entry = resolveCatalogQuery(props.variant, props.legacyScope, filter ?? '')
  if (entry.branch && entry.primaryKey) {
    window.location.replace(productNodePath(props.locale, entry.primaryKey, entry.branch) + window.location.hash)
    return
  }
  if (!filter || !entry.primaryKey || entry.primaryKey === activeKeyState.value) return
  const target = productCategory(entry.primaryKey)
  if (!target) return
  void loadSearch().then(() => {
    if (indexStatus.value === 'success') applyScope(target, indexProducts.value)
  })
}

onMounted(() => {
  applyLegacyQuery()
})
</script>
