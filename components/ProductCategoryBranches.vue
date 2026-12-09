<template>
  <ul class="category-branches">
    <li v-for="node in nodes" :key="node.key">
      <details v-if="node.children.length" :open="activeTrail.includes(node.key)">
        <summary>{{ productCategoryName(node, locale) }}</summary>
        <NuxtLink :to="linkTo(node.key)" :aria-current-value="active === node.key ? 'true' : 'false'">
          {{ allLabel }} {{ productCategoryName(node, locale) }}
        </NuxtLink>
        <ProductCategoryBranches v-bind="{ nodes: node.children, active, activeTrail, locale, allLabel, linkTo }" />
      </details>
      <NuxtLink v-else :to="linkTo(node.key)" :aria-current-value="active === node.key ? 'true' : 'false'">
        {{ productCategoryName(node, locale) }}
      </NuxtLink>
    </li>
  </ul>
</template>

<script setup lang="ts">
import { productCategoryName, type ProductCategoryNode } from '~/config/productTaxonomy'
import type { PortalLocale } from '~/utils/portalLocale'
import type { RouteLocationRaw } from 'vue-router'

defineProps<{
  nodes: ProductCategoryNode[]
  active: string
  activeTrail: string[]
  locale: PortalLocale
  allLabel: string
  linkTo: (key: string) => RouteLocationRaw
}>()
</script>

<style scoped>
.category-branches {
  list-style: none;
  padding-inline-start: 14px;
  border-inline-start: 1px solid var(--color-border-light);
}

summary,
a {
  min-height: 40px;
  padding-block: 8px;
  overflow-wrap: anywhere;
}

summary {
  cursor: pointer;
  font-weight: 600;
}

a {
  display: block;
  width: fit-content;
  color: var(--color-text-primary);
}

a[aria-current="true"] {
  font-weight: 700;
  text-decoration: underline;
}
</style>
