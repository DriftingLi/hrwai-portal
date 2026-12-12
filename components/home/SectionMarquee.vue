<template>
  <section class="portal-marquee" :aria-label="label">
    <!-- 两条同内容轨道实现无缝循环；第二条对读屏隐藏 -->
    <ul class="portal-marquee__track">
      <li v-for="(item, index) in items" :key="'a-' + index" class="portal-marquee__item">{{ item }}</li>
    </ul>
    <ul class="portal-marquee__track" aria-hidden="true">
      <li v-for="(item, index) in items" :key="'b-' + index" class="portal-marquee__item">{{ item }}</li>
    </ul>
  </section>
</template>

<script setup lang="ts">
import { productCatalogCategories, productCategoryName } from '~/config/productTaxonomy'
import { usePortalLocale } from '~/composables/usePortalLocale'

const { locale } = usePortalLocale()

const marqueeCopy = {
  zh: { label: '设备类别' },
  en: { label: 'Equipment categories' },
  ru: { label: 'Категории техники' }
}
const copy = computed(() => marqueeCopy[locale.value])
const items = computed(() =>
  productCatalogCategories.map(category => productCategoryName(category, locale.value))
)
const label = computed(() => copy.value.label)
</script>

<style scoped>
.portal-marquee__track {
  margin: 0;
  padding: 0;
  list-style: none;
}
</style>
