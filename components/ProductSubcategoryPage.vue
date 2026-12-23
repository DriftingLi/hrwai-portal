<template>
  <ProductCatalogLayout :active="primary.key" :locale="locale" :label="copy.categories">
    <template #heading>
      <div class="catalog-heading">
        <h1>{{ name(node) }}</h1>
      </div>
      <nav class="catalog-breadcrumb" :aria-label="copy.breadcrumb">
        <ol>
          <li><NuxtLink :to="catalogPath">{{ identity.products }}</NuxtLink></li>
          <li v-for="crumb in trail" :key="crumb.key">
            <NuxtLink v-if="crumb.key !== node.key" :to="productCategoryHref(locale, crumb.key)">{{ name(crumb) }}</NuxtLink>
            <span v-else aria-current="page">{{ name(crumb) }}</span>
          </li>
        </ol>
      </nav>
    </template>

    <div v-if="catalogError" class="catalog-section" role="alert">
      {{ copy.unavailable }}
      <button type="button" class="group-toggle" @click="refresh()">{{ copy.retry }}</button>
    </div>
    <p v-else-if="status === 'pending'" class="catalog-section" role="status">{{ copy.loading }}</p>

    <template v-else>
      <section v-if="children.length" class="catalog-section" :class="{ 'catalog-section--grouped': children.some(child => child.children.length) }">
        <h2>{{ name(node) }}</h2>
        <ProductCatalogCards
          :nodes="children" :primary="primary.key" :locale="locale" :counts="data.counts"
          :thumbnail="thumbnail" :fallback="productCategorySilhouette"
        />
      </section>
      <section v-if="ownModels.length" class="catalog-section">
        <h2 v-if="children.length">{{ copy.ownProducts }}</h2>
        <ProductCatalogModels :models="ownModels" :locale="locale" />
      </section>
      <p v-if="!children.length && !ownModels.length" class="catalog-section equipment-empty">{{ copy.empty }}</p>
    </template>
  </ProductCatalogLayout>
</template>

<script setup lang="ts">
import ProductCatalogCards from '~/components/ProductCatalogCards.vue'
import ProductCatalogLayout from '~/components/ProductCatalogLayout.vue'
import ProductCatalogModels from '~/components/ProductCatalogModels.vue'
import {
  productCatalogCategories, productCategory, productCategoryContains, productCategoryName,
  productCategoryTrail, productCategoryTree, type ProductCategory
} from '~/config/productTaxonomy'
import { usePortalAlternates } from '~/composables/usePortalAlternates'
import { usePortalLocale } from '~/composables/usePortalLocale'
import { useProductCatalogCopy, useProductCatalogScope, productCategoryCover, productCategoryHref, productCategorySilhouette } from '~/composables/useProductCatalog'
import { useSiteLinks } from '~/composables/useSiteLinks'
import { portalLocales, productNodePath } from '~/utils/portalLocale'
import { toAbsoluteUrl } from '~/utils/siteUrl'
import { breadcrumbListJsonLd, jsonLdScript } from '~/utils/structuredData'

const route = useRoute()
const { catalogPath, identity, locale } = usePortalLocale()
const { site } = useSiteLinks()
const origin = useRequestURL().origin
const copy = useProductCatalogCopy()

// 路径只取「一级分类 + 节点」两段，分类树再深也不增加层级。
const primary = productCatalogCategories.find(category => category.key === String(route.params.category ?? ''))
const node = productCategory(String(route.params.sub ?? ''))

if (!primary || !node || node.key === primary.key || !productCategoryContains(primary.key, node.key)) {
  throw createError({ statusCode: 404, statusMessage: 'Product category not found' })
}

const trail = productCategoryTrail(node.key).slice(productCategoryTrail(primary.key).length - 1)
const children = productCategoryTree(node.key)
const { data, error: catalogError, status, refresh } = await useProductCatalogScope(ref(node.key))
const ownModels = computed(() => data.value.models[node.key] ?? [])

const paths = Object.fromEntries(
  portalLocales.map(key => [key, productNodePath(key, primary.key, node.key)])
) as Record<typeof portalLocales[number], string>

const title = computed(() => name(node))
usePortalAlternates(paths, productNodePath('zh', primary.key, node.key))
useSeoMeta({
  title,
  description: () => copy.value.description,
  ogTitle: title,
  ogDescription: () => copy.value.description,
  ogUrl: () => site(paths[locale.value]),
  ogType: 'website'
})

// The visible nav starts at the products directory, so the structured trail
// has the same entries and omits the site home entry used on catalog/detail pages.
const breadcrumbs = computed(() => [
  { name: identity.value.products, item: toAbsoluteUrl(site(catalogPath.value), origin) },
  ...trail.map(crumb => ({
    name: name(crumb),
    item: toAbsoluteUrl(site(productCategoryHref(locale.value, crumb.key)), origin)
  }))
])

useHead(() => ({ script: [jsonLdScript(breadcrumbListJsonLd(breadcrumbs.value))] }))

function name(category: ProductCategory) {
  return productCategoryName(category, locale.value)
}

function thumbnail(key: string) {
  return data.value.thumbnails[key] ?? productCategoryCover(key)
}
</script>
