<template>
  <section id="products" class="home-section equipment-section" aria-labelledby="equipment-title">
    <div class="portal-shell">
      <header class="portal-section-heading">
        <div>
          <p class="portal-eyebrow">HRWAI-TECH</p>
          <h2 id="equipment-title">{{ identity.products }}</h2>
        </div>
        <NuxtLink :to="catalogPath" class="portal-text-link">
          {{ catalogLabels[locale] }} <span aria-hidden="true">→</span>
        </NuxtLink>
      </header>

      <ul class="category-grid">
        <li v-for="category in categories" :key="category.key">
          <NuxtLink
            :to="productCategoryPath(locale, category.key)"
            :aria-labelledby="'category-title-' + category.key"
            :aria-describedby="'category-count-' + category.key"
            class="category-card" :class="{ compact: !category.src }"
          >
            <div class="category-figure">
              <img v-if="category.src" :key="category.src" :src="category.src" alt="" loading="lazy" decoding="async"
                @error="failedImages.add(category.src)" />
              <EquipmentSilhouette v-else :category="category.cover" />
            </div>
            <span :id="'category-title-' + category.key" class="category-title">
              {{ productCategoryName(category, locale) }}
            </span>
            <div class="category-footer">
              <span :id="'category-count-' + category.key" class="category-count">
                <template v-if="category.count">{{ category.count }} {{ countLabel(category.count) }}</template>
                <template v-else>{{ countsError ? actions[locale] : emptyLabels[locale] }}</template>
              </span>
              <span class="category-arrow" aria-hidden="true">→</span>
            </div>
          </NuxtLink>
        </li>
      </ul>
    </div>
  </section>
</template>

<script setup lang="ts">
import EquipmentSilhouette from '~/components/home/EquipmentSilhouette.vue'
import { productCategoryCover } from '~/composables/useProductCatalog'
import { usePortalProducts } from '~/api/portalProducts'
import { isEquipmentCategory } from '~/config/equipment'
import { productCatalogCategories, productCategoryName, productCategoryTrail, productScopeCount } from '~/config/productTaxonomy'
import { usePortalLocale } from '~/composables/usePortalLocale'
import { productCategoryPath } from '~/utils/portalLocale'
import { productCountLabel } from '~/utils/productCount'

const { catalogPath, locale, identity } = usePortalLocale()
const catalog = usePortalProducts()
const live = useRuntimeConfig().public.productCatalog
const preferredCovers: Record<string, string> = {
  'road-rollers': 'prd-000347',
  pavers: 'prd-000351',
  'cold-planers': 'prd-000355',
  'mixing-plants': 'prd-000357',
}
const primaryKeys = new Set(productCatalogCategories.map(category => category.key))
const [{ data: counts, error: countsError }, { data: covers }] = await Promise.all([
  useAsyncData('portal-product-counts', catalog.counts, {
    default: () => ({} as Record<string, number>)
  }),
  useAsyncData('portal-home-covers', async () => {
    const result: Record<string, string> = {}
    if (!live) return result
    // 指定机型没有上架图片时，按后台顺序使用第一张可用图片。
    for (const item of await catalog.list()) {
      const image = item.image?.trim() || item.images?.find(src => src?.trim())?.trim()
      if (!image) continue
      const primary = productCategoryTrail(item.category).find(node => primaryKeys.has(node.key))
      if (primary && (!result[primary.key] || (item.id && preferredCovers[primary.key] === item.id))) result[primary.key] = image
    }
    return result
  })
])
const failedImages = reactive(new Set<string>())
const categories = computed(() => productCatalogCategories.map(category => {
  const cover = isEquipmentCategory(category.key) ? category.key : 'drill-rigs' as const
  const src = [covers.value?.[category.key], productCategoryCover(cover)]
    .find(url => url && !failedImages.has(url))
  return { ...category, cover, src, count: productScopeCount(category.key, counts.value) }
}).sort((a, b) => Number(b.key === 'mining') - Number(a.key === 'mining') || Number(!!b.src) - Number(!!a.src)))
const actions = { zh: '查看产品', en: 'View products', ru: 'Смотреть продукцию' }
const catalogLabels = { zh: '全部分类', en: 'All categories', ru: 'Все категории' }
const emptyLabels = { zh: '暂无产品', en: 'No products yet', ru: 'Товаров пока нет' }
function countLabel(count: number) {
  return productCountLabel(count, locale.value)
}
</script>

<style scoped>
.portal-section-heading { align-items: end; }
h2 { margin-top: 12px; }
.category-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: clamp(16px, 2vw, 32px);
  list-style: none;
}
.category-card {
  display: grid;
  height: 100%;
  grid-template-rows: auto 1fr auto;
  gap: 8px;
  border-bottom: 1px solid var(--color-border);
  padding-bottom: 16px;
  transition: border-color var(--duration-hover);
}
.category-figure {
  position: relative;
  display: grid;
  place-items: center;
  overflow: hidden;
  margin-bottom: 12px;
  aspect-ratio: 1.6;
  border-radius: var(--radius-lg);
  background: #f4f6f5;
}
.category-figure img {
  position: absolute;
  inset: 7%;
  width: 86%;
  height: 86%;
  object-fit: contain;
  mix-blend-mode: multiply;
  transition: transform var(--duration-slow) ease-out;
}
.category-title { font-size: clamp(20px, 1.7vw, 26px); font-weight: 600; line-height: 1.3; overflow-wrap: anywhere; }
.category-footer { display: flex; align-items: center; justify-content: space-between; gap: 6px; }
.category-count { font-size: var(--text-sm); color: var(--color-text-secondary); }
.category-arrow {
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  flex-shrink: 0;
  border-radius: var(--radius-button);
  color: var(--color-primary-600);
  background: var(--color-primary-50);
  font-size: 22px;
  transition: color var(--duration-hover), background var(--duration-hover);
}
.category-card:is(:hover,:focus-visible) { border-color: var(--color-primary-600); }
.category-card:is(:hover,:focus-visible) img { transform: scale(1.05); }
.category-card:is(:hover,:focus-visible) .category-arrow { color: white; background: var(--color-primary-600); }
.compact { grid-template-columns: 26% 1fr; grid-template-rows: 1fr auto; align-items: center; }
.compact .category-title { font-size: var(--text-lg); }
.compact .category-figure { grid-row: span 2; background: transparent; margin: 0; color: #30443c; }
.compact svg { width: 90%; }
@media (max-width: 900px) {
  .category-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 600px) {
  .category-title, .compact .category-title { font-size: var(--text-base); }
  .category-figure { margin: 0; aspect-ratio: 1.32; }
  .compact { grid-template-columns: 1fr; grid-template-rows: auto 1fr auto; }
  .compact .category-figure { grid-row: auto; width: 66%; aspect-ratio: 2; }
  .category-card { padding-bottom: 10px; }
  .category-arrow { width: 30px; height: 30px; }
  .category-count { font-size: 13px; }
}
@media (max-width: 359px) {
  .category-grid { grid-template-columns: minmax(0, 1fr); }
}
</style>
