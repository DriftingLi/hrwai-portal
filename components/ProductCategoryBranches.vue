<template>
  <ul class="category-list">
    <li v-for="category in nodes" :key="category.key">
      <button
        type="button"
        class="category-row"
        :aria-expanded="openCategory?.key === category.key"
        @click="$emit('select', category.key)"
      >
        <span class="catalog-image">
          <img v-if="thumbnail(category.key)" :src="thumbnail(category.key)" alt="" loading="lazy" decoding="async" />
          <EquipmentSilhouette v-else-if="fallback" :category="fallback" />
        </span>
        <span>{{ productCategoryName(category, locale) }}</span>
        <span class="category-chevron" aria-hidden="true"></span>
      </button>
      <div v-if="openCategory?.key === category.key" class="catalog-branch">
        <ProductCategoryBranches
          v-if="category.children.length"
          :nodes="category.children"
          v-bind="{ expanded, locale, thumbnail, fallback }"
          @select="$emit('select', $event)"
        >
          <template #default="{ category: child }"><slot :category="child" /></template>
        </ProductCategoryBranches>
        <slot :category="category" />
      </div>
    </li>
  </ul>
</template>

<script setup lang="ts">
import type { EquipmentCategory } from '~/config/equipment'
import { productCategoryName, type ProductCategoryNode } from '~/config/productTaxonomy'
import type { PortalLocale } from '~/utils/portalLocale'

const props = defineProps<{
  nodes: ProductCategoryNode[]
  expanded: string[]
  locale: PortalLocale
  thumbnail: (key: string) => string | undefined
  fallback?: EquipmentCategory
}>()
defineEmits<{ select: [key: string] }>()
defineSlots<{ default(props: { category: ProductCategoryNode }): unknown }>()

const openCategory = computed(() => props.nodes.find(category => props.expanded.includes(category.key)))
</script>

<style scoped>
.category-list {
  margin-top: 8px;
  list-style: none;
}

.category-list > li + li {
  border-top: 1px solid var(--color-border-light);
}

.category-row {
  display: grid;
  grid-template-columns: clamp(38px, 5.4vw, 60px) minmax(0, 1fr) auto;
  align-items: center;
  gap: clamp(8px, 1.4vw, 16px);
  width: 100%;
  min-height: 48px;
  padding: 6px clamp(4px, 1vw, 12px);
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: clamp(13px, 1.4vw, 16px);
  font-weight: 600;
  text-align: start;
  overflow-wrap: anywhere;
  cursor: pointer;
}

.catalog-image {
  display: grid;
  place-items: center;
  width: 100%;
  aspect-ratio: 3 / 2;
  overflow: hidden;
  border-radius: 4px;
  background: var(--surface-card-alt);
  color: var(--color-text-secondary);
  --category-surface: var(--surface-card-alt);
}

.catalog-image img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.catalog-image svg {
  width: 74%;
}

.category-row:is(:hover, [aria-expanded="true"]) {
  background: var(--surface-card-alt);
  color: var(--color-primary-700);
}

.category-row:focus-visible {
  outline-offset: -2px;
}

.category-chevron {
  width: 7px;
  height: 7px;
  margin-inline: 3px;
  border-right: 1px solid currentColor;
  border-bottom: 1px solid currentColor;
  transform: rotate(45deg) translateY(-2px);
}

.category-row[aria-expanded="true"] .category-chevron {
  transform: rotate(225deg) translateY(-2px);
}

.catalog-branch {
  margin-block: 4px 10px;
  padding: 1px 0 4px clamp(6px, 1.5vw, 16px);
  border-inline-start: 2px solid var(--color-primary-100);
}
</style>
