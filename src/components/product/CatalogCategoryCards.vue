<template>
  <ul class="catalog-cards catalog-card-grid">
    <li v-for="node in nodes" :key="node.key" :class="{ 'catalog-branch': previewChildren && node.children.length }">
      <a class="catalog-card" :href="productNodePath(locale, primary, node.key)">
        <span class="catalog-card-figure">
          <img v-if="thumbnail(node.key)" :src="thumbnail(node.key)" alt="" loading="lazy" decoding="async" />
          <EquipmentSilhouette v-else-if="fallback(node.key)" :category="fallback(node.key)!" />
        </span>
        <span class="catalog-card-name">{{ productCategoryName(node, locale) }}</span>
        <span class="catalog-card-meta">
          <span class="catalog-card-count">
            <strong>{{ count(node.key) }}</strong> {{ productCountLabel(count(node.key), locale) }}
          </span>
          <ProductArrow class="catalog-card-arrow"/>
        </span>
      </a>
      <CatalogCategoryCards
        v-if="previewChildren && node.children.length"
        class="catalog-branch-children"
        :nodes="node.children"
        :preview-children="false"
        :primary="primary"
        :locale="locale"
        :counts="counts"
        :thumbnails="thumbnails"
      />
    </li>
  </ul>
</template>

<script setup lang="ts">
import EquipmentSilhouette from './EquipmentSilhouette.vue'
import ProductArrow from './ProductArrow.vue'
import { productCategoryCover, productCategorySilhouette } from '../../catalog/helpers'
import type { EquipmentCategory } from '../../catalog/equipment'
import { productCategoryName, productScopeCount, type ProductCategoryNode } from '../../catalog/taxonomy'
import { productNodePath, type PortalLocale } from '../../i18n/locale'
import { productCountLabel } from '../../i18n/product-count'

const props = withDefaults(defineProps<{
  nodes: ProductCategoryNode[]
  primary: string
  locale: PortalLocale
  counts: Record<string, number>
  thumbnails: Record<string, string>
  previewChildren?: boolean
}>(), { previewChildren: true })

function count(key: string) {
  return productScopeCount(key, props.counts)
}
function thumbnail(key: string): string | undefined {
  return props.thumbnails[key] ?? productCategoryCover(key)
}
function fallback(key: string): EquipmentCategory | undefined {
  return productCategorySilhouette(key)
}
</script>

<style scoped>
.catalog-cards {
  --catalog-card-min: clamp(10rem, 18vw, 12.5rem);
  margin-top: 12px;
}

.catalog-card {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: auto 1fr auto;
  gap: 8px;
  height: 100%;
  padding: clamp(10px, 1.4vw, 16px);
  border: 1px solid var(--color-border-light);
  border-radius: 6px;
  background: var(--color-bg-card);
  color: inherit;
  transition: border-color 180ms ease, box-shadow 180ms ease;
}

.catalog-card:is(:hover, :focus-visible) {
  border-color: var(--color-primary-300);
  box-shadow: 0 4px 14px rgb(36 37 35 / 10%);
}

.catalog-card-figure {
  position: relative;
  width: 100%;
  aspect-ratio: 3 / 2;
  max-height: 10.5rem;
  overflow: hidden;
  border-radius: 6px;
  background: var(--surface-card-alt);
  color: var(--color-text-secondary);
  --category-surface: var(--surface-card-alt);
}

.catalog-card-figure :is(img, svg) {
  position: absolute;
  inset: 0;
  margin: auto;
  height: 100%;
}

.catalog-card-figure img {
  width: 100%;
  object-fit: contain;
}

.catalog-card-figure svg {
  width: 74%;
}

.catalog-card-name {
  align-self: center;
  font-size: clamp(14px, 1.4vw, 17px);
  font-weight: 700;
  line-height: 1.3;
  overflow-wrap: anywhere;
}

.catalog-card-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 13px;
  color: var(--color-text-secondary);
}

.catalog-card-count {
  overflow-wrap: anywhere;
}

.catalog-card-count strong {
  color: var(--color-primary-700);
  font-size: 15px;
}

.catalog-card-arrow {
  color: var(--color-primary-700);
}

.catalog-branch-children {
  display: none;
}

@media (max-width: 600px) {
  .catalog-cards {
    --catalog-card-min: 4.5rem;
    margin-top: 8px;
  }

  .catalog-card {
    grid-template-rows: auto 1fr;
    gap: 5px;
    min-height: 44px;
    padding: 2px;
    border-color: transparent;
    border-radius: 8px;
    background: transparent;
  }

  .catalog-card-figure {
    justify-self: center;
    width: min(100%, var(--catalog-thumbnail-size));
    aspect-ratio: 1;
    background: var(--color-primary-50);
    --category-surface: var(--color-primary-50);
  }

  .catalog-card-figure img {
    mix-blend-mode: multiply;
  }

  .catalog-card-name {
    align-self: start;
    font-size: 13px;
    font-weight: 600;
    text-align: center;
  }

  .catalog-card-meta {
    display: none;
  }

  .catalog-branch {
    grid-column: 1 / -1;
    padding: 4px 10px 10px;
    border: 1px solid var(--color-border-light);
    border-radius: 12px;
    background: var(--color-bg-card);
  }

  .catalog-branch > .catalog-card {
    grid-template-columns: minmax(0, 1fr) auto;
    grid-template-rows: auto;
    align-items: center;
    height: auto;
  }

  .catalog-branch > .catalog-card :is(.catalog-card-figure, .catalog-card-count) {
    display: none;
  }

  .catalog-branch > .catalog-card .catalog-card-name {
    align-self: center;
    font-size: 15px;
    text-align: start;
  }

  .catalog-branch > .catalog-card .catalog-card-meta {
    display: flex;
  }

  .catalog-branch-children {
    display: grid;
    margin-top: 2px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .catalog-card {
    transition: none;
  }
}
</style>