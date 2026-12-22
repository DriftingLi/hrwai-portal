<template>
  <ProductCatalogLayout :active="active.key" :locale="locale" :label="copy.categories">
    <template #heading>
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
    </template>

    <div v-if="searching" :aria-label="copy.searchResults" role="region">
      <section v-if="matchedCategories.length" class="catalog-section">
        <h2>{{ copy.categories }}</h2>
        <ul class="category-results">
          <li v-for="entry in matchedCategories" :key="entry.category.key">
            <NuxtLink :to="productCategoryHref(locale, entry.category.key)">
              <span>{{ name(entry.category) }}</span>
              <small v-if="entry.breadcrumb">{{ entry.breadcrumb }}</small>
            </NuxtLink>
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

    <template v-else>
      <div v-if="catalogError" class="catalog-section" role="alert">
        {{ copy.unavailable }}
        <button type="button" class="group-toggle" @click="refresh()">{{ copy.retry }}</button>
      </div>
      <p v-else-if="status === 'pending'" class="catalog-section" role="status">{{ copy.loading }}</p>

      <section v-else class="catalog-section" :class="{ 'catalog-section--grouped': children.some(node => node.children.length) }">
        <h2>{{ name(active) }}</h2>
        <ProductCatalogCards
          v-if="children.length"
          :nodes="children" :primary="active.key" :locale="locale" :counts="data.counts"
          :thumbnail="thumbnail" :fallback="productCategorySilhouette"
        />
        <ProductCatalogModels v-if="ownModels.length" :models="ownModels" :locale="locale" />
        <p v-if="!children.length && !ownModels.length" class="equipment-empty">{{ copy.empty }}</p>
      </section>
    </template>
  </ProductCatalogLayout>
</template>

<script setup lang="ts">
import { usePortalProducts } from '~/api/portalProducts'
import ProductCatalogCards from '~/components/ProductCatalogCards.vue'
import ProductCatalogLayout from '~/components/ProductCatalogLayout.vue'
import ProductCatalogModels from '~/components/ProductCatalogModels.vue'
import { productCategory } from '~/config/productTaxonomy'
import {
  productCatalogCategories, productCatalogEntry, productCategories, productCategoryName, productCategoryTrail,
  productCategoryTree, productGroups, type ProductCategory
} from '~/config/productTaxonomy'

import { usePortalAlternates } from '~/composables/usePortalAlternates'
import { usePortalLocale } from '~/composables/usePortalLocale'
import { useProductCatalogCopy, useProductCatalogScope, productCategoryCover, productCategoryHref, productCategorySilhouette } from '~/composables/useProductCatalog'
import { useSiteLinks } from '~/composables/useSiteLinks'
import { portalLocales, productCatalogPaths, productCategoryPath, productNodePath, type PortalLocale } from '~/utils/portalLocale'

const route = useRoute()
const { catalogPath, homePath, identity, locale } = usePortalLocale()
const { site } = useSiteLinks()
const origin = useRequestURL().origin
const absolute = (path: string) => new URL(path, origin).href
const catalog = usePortalProducts()
const copy = useProductCatalogCopy()

const legacyGroup = String(route.params.group ?? '')
const legacyCategory = String(route.params.category ?? '')
if ((legacyGroup && !productGroups.some(group => group.key === legacyGroup)) ||
    (legacyCategory && !productCategory(legacyCategory))) {
  throw createError({ statusCode: 404, statusMessage: 'Equipment category not found' })
}

const filter = computed(() => typeof route.query.category === 'string' ? route.query.category : undefined)
const entry = computed(() => productCatalogEntry({ group: legacyGroup, category: legacyCategory, filter: filter.value }))
const active = computed(() => entry.value.primary)

// 旧深链（?category= 指向一级分类之下的节点）改走深层页。
async function redirectBranch(branch: string) {
  if (!branch) return
  await navigateTo(productNodePath(locale.value, active.value.key, branch), { replace: true, redirectCode: 302 })
}
await redirectBranch(entry.value.branch)
watch(() => entry.value.branch, redirectBranch)

const query = ref('')
const searchInput = ref<HTMLInputElement>()
const terms = computed(() => normalize(query.value).trim().split(/\s+/).filter(Boolean))
const searching = computed(() => terms.value.length > 0)

const children = computed(() => productCategoryTree(active.value.key))
const { data, error: catalogError, status, refresh } = await useProductCatalogScope(computed(() => active.value.key))
const ownModels = computed(() => data.value.models[active.value.key] ?? [])

// /products 是总览页；/products/[category] 的 SEO 必须落到具体分类，
// 否则各分类页共用 canonical=/products，会被搜索引擎合并成同一页。
const isCategoryPage = computed(() => Boolean(legacyCategory || legacyGroup))
const seoPaths = computed(() => isCategoryPage.value
  ? Object.fromEntries(portalLocales.map((key) => [key, productCategoryPath(key, active.value.key)])) as Record<PortalLocale, string>
  : productCatalogPaths
)
const title = computed(() => isCategoryPage.value ? name(active.value) : identity.value.products)

usePortalAlternates(seoPaths, computed(() => seoPaths.value.zh))
useSeoMeta({
  title,
  description: () => copy.value.description,
  ogTitle: title,
  ogDescription: () => copy.value.description,
  ogUrl: () => site(seoPaths.value[locale.value]),
  ogType: 'website'
})

const breadcrumbs = computed(() => {
  const items: { name: string, item: string }[] = [
    { name: identity.value.name, item: absolute(site(homePath.value)) },
    { name: identity.value.products, item: absolute(site(catalogPath.value)) }
  ]
  if (isCategoryPage.value) {
    const trail = productCategoryTrail(active.value.key)
    const start = trail.findIndex(node => productCatalogCategories.some(primary => primary.key === node.key))
    for (const node of start === -1 ? [] : trail.slice(start)) {
      items.push({ name: name(node), item: absolute(site(productCategoryHref(locale.value, node.key))) })
    }
  }
  return items
})

useHead(() => ({
  script: [{
    type: 'application/ld+json',
    textContent: JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: breadcrumbs.value.map((entry, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: entry.name,
        item: entry.item
      }))
    }).replaceAll('<', '\\u003c')
  }]
}))

function name(category: ProductCategory) {
  return productCategoryName(category, locale.value)
}

function clearSearch() {
  query.value = ''
  searchInput.value?.focus()
}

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
  return data.value.thumbnails[key] ?? productCategoryCover(key)
}
</script>
