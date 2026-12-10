<template>
  <nav class="catalog-sidebar" :aria-label="label">
    <ul>
      <li v-for="category in productCatalogCategories" :key="category.key">
        <NuxtLink
          :to="productCategoryPath(locale, category.key)"
          :aria-current="category.key === active ? 'page' : undefined"
        >
          {{ productCategoryName(category, locale) }}
        </NuxtLink>
      </li>
    </ul>
  </nav>
</template>

<script setup lang="ts">
import { productCatalogCategories, productCategoryName } from '~/config/productTaxonomy'
import { productCategoryPath, type PortalLocale } from '~/utils/portalLocale'

defineProps<{ active: string, locale: PortalLocale, label: string }>()
</script>

<style scoped>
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

.catalog-sidebar a {
  width: 100%;
  border: 0;
  background: transparent;
  font: inherit;
  text-align: start;
  cursor: pointer;
  display: flex;
  align-items: center;
  min-height: 48px;
  padding: 10px 12px;
  border-inline-start: 3px solid transparent;
  color: var(--color-text-secondary);
  font-size: 14px;
  line-height: 1.35;
  overflow-wrap: anywhere;
}

.catalog-sidebar a:hover {
  color: var(--color-primary-700);
  background: var(--surface-card-alt);
}

.catalog-sidebar a[aria-current='page'] {
  border-inline-start-color: var(--color-primary-600);
  color: var(--color-primary-700);
  background: var(--color-primary-50);
  font-weight: 700;
}

.catalog-sidebar a:focus-visible {
  outline-offset: -4px;
}

@media (max-width: 760px) {
  .catalog-sidebar {
    top: calc(var(--header-height) + 46px);
    max-height: calc(100dvh - var(--header-height) - 60px);
  }

  .catalog-sidebar a {
    padding-inline: 7px;
    font-size: 13px;
  }
}

@media (max-width: 600px) {
  .catalog-sidebar a {
    display: block;
    min-height: 44px;
    padding: 13px 6px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}
</style>
