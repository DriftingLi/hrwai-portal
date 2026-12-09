<template>
  <nav class="group-filters" :aria-label="copy.categories">
    <ol v-if="trail.length" class="filter-trail">
      <li><NuxtLink :to="linkTo(group)" aria-current-value="false">{{ copy.all }}</NuxtLink></li>
      <li v-for="node in trail" :key="node.key">
        <span aria-hidden="true"> / </span>
        <span v-if="node.key === active" aria-current="true">{{ name(node) }}</span>
        <NuxtLink v-else :to="linkTo(node.key)" aria-current-value="false">{{ name(node) }}</NuxtLink>
      </li>
    </ol>
    <ul class="filter-options">
      <li><NuxtLink :to="linkTo(group)" :aria-current-value="active === group ? 'true' : 'false'">{{ copy.all }}</NuxtLink></li>
      <li v-for="node in quickOptions" :key="node.key">
        <NuxtLink :to="linkTo(node.key)" :aria-current-value="active === node.key ? 'true' : 'false'">{{ name(node) }}</NuxtLink>
      </li>
    </ul>
    <details class="filter-panel">
      <summary>{{ copy.categories }}</summary>
      <ProductCategoryBranches
        :nodes="tree" :active="active" :active-trail="trailKeys" :locale="locale"
        :all-label="copy.all" :link-to="linkTo"
      />
    </details>
  </nav>
</template>

<script setup lang="ts">
import { isEquipmentCategory } from '~/config/equipment'
import { productCategoryChildren, productCategoryName, productCategoryTrail, productCategoryTree, productScopeCount, type ProductCategory } from '~/config/productTaxonomy'
import { productGroupPath, type PortalLocale } from '~/utils/portalLocale'

const props = defineProps<{
  group: string
  active: string
  counts: Record<string, number>
  locale: PortalLocale
}>()
const labels = {
  zh: { all: '全部', categories: '全部分类' },
  en: { all: 'All', categories: 'All categories' },
  ru: { all: 'Все', categories: 'Все категории' }
}
const copy = computed(() => labels[props.locale])
const trail = computed(() => productCategoryTrail(props.active).slice(1))
const trailKeys = computed(() => trail.value.map(node => node.key))
const tree = computed(() => productCategoryTree(props.group))
const quickOptions = computed(() => {
  const children = productCategoryChildren(props.active)
  const current = trail.value.at(-1)
  const candidates = children.length || !current ? children : productCategoryChildren(current.parent)
  const published = candidates.filter(node => productScopeCount(node.key, props.counts) > 0).slice(0, 6)
  return candidates.filter(node => node.key === props.active || isEquipmentCategory(node.key) || published.includes(node))
})

function name(node: ProductCategory) {
  return productCategoryName(node, props.locale)
}

function linkTo(key: string) {
  return {
    path: productGroupPath(props.locale, props.group),
    query: key === props.group ? {} : { category: key }
  }
}
</script>

<style scoped>
.group-filters {
  display: grid;
  gap: 12px;
  margin-block-end: clamp(18px, 3vw, 38px);
}

.filter-trail,
.filter-options {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  list-style: none;
}

.filter-trail {
  font-size: 14px;
}

.filter-options a {
  display: grid;
  place-items: center start;
  min-height: 44px;
  padding: 6px 12px;
  border: 1px solid var(--color-border-light);
  color: inherit;
  text-decoration: none;
}

.filter-options a[aria-current="true"] {
  background: #303b42;
  color: #fff;
}

.filter-panel {
  border: 1px solid var(--color-border-light);
  padding-inline: 12px;
  background: var(--color-bg-card);
}

.filter-panel > summary {
  min-height: 44px;
  padding-block: 10px;
  cursor: pointer;
  font-weight: 600;
}

.filter-panel[open] {
  padding-bottom: 10px;
}
</style>
