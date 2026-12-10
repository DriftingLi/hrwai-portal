<template>
  <div class="portal-shell catalog-page">
    <slot name="heading" />
    <div class="catalog-layout">
      <ProductCatalogSidebar :active="active" :locale="locale" :label="label" />
      <div class="catalog-sections">
        <slot />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import ProductCatalogSidebar from '~/components/ProductCatalogSidebar.vue'
import type { PortalLocale } from '~/utils/portalLocale'

defineProps<{ active: string, locale: PortalLocale, label: string }>()
</script>

<style scoped>
.catalog-page {
  padding-block: clamp(24px, 4.6vw, 64px);
}

.catalog-layout {
  display: grid;
  grid-template-columns: clamp(88px, 18.5vw, 200px) minmax(0, 1fr);
  gap: clamp(8px, 2vw, 30px);
  align-items: start;
}

.catalog-sections {
  display: grid;
  gap: clamp(10px, 1.6vw, 20px);
  min-width: 0;
}

@media (max-width: 600px) {
  .catalog-page {
    width: calc(100% - 16px);
    padding-block: 16px 24px;
  }

  .catalog-layout {
    grid-template-columns: clamp(76px, 22vw, 120px) minmax(0, 1fr);
    gap: 8px;
  }
}
</style>
