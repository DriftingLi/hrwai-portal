<template>
  <section id="products" class="equipment-section" aria-labelledby="equipment-title">
    <div class="portal-shell">
      <header class="portal-section-heading">
        <h2 id="equipment-title">{{ identity.products }}</h2>
        <NuxtLink :to="catalogPath" class="portal-text-link">
          {{ catalogLabels[locale] }} <span aria-hidden="true">→</span>
        </NuxtLink>
      </header>

      <ul class="category-grid">
        <li v-for="category in categories" :key="category.key">
          <NuxtLink
            :to="{ path: catalogPath, query: { category: category.key } }"
            :aria-labelledby="'category-title-' + category.key"
            :aria-describedby="'category-count-' + category.key"
            class="category-card"
          >
            <div class="category-figure">
              <EquipmentSilhouette :category="category.cover" />
            </div>
            <span :id="'category-title-' + category.key" class="category-title">
              {{ productCategoryName(category, locale) }}
            </span>
            <div v-if="category.count" class="category-footer">
              <span class="category-action" aria-hidden="true">{{ actions[locale] }} <span>→</span></span>
              <span :id="'category-count-' + category.key" class="category-count">
                <strong>{{ category.count }}</strong> {{ countLabel(category.count) }}
              </span>
            </div>
            <span v-else :id="'category-count-' + category.key" class="category-empty">
              {{ countsError ? actions[locale] : emptyLabels[locale] }} <span aria-hidden="true">→</span>
            </span>
          </NuxtLink>
        </li>
      </ul>
    </div>
  </section>
</template>

<script setup lang="ts">
import EquipmentSilhouette from '~/components/home/EquipmentSilhouette.vue'
import { usePortalProducts } from '~/api/portalProducts'
import { isEquipmentCategory } from '~/config/equipment'
import { productCatalogCategories, productCategoryName, productScopeCount } from '~/config/productTaxonomy'
import { usePortalLocale } from '~/composables/usePortalLocale'

const { catalogPath, identity, locale } = usePortalLocale()
const catalog = usePortalProducts()
const { data: counts, error: countsError } = await useAsyncData('portal-product-counts', catalog.counts, {
  default: () => ({} as Record<string, number>)
})
const categories = computed(() => productCatalogCategories.map(category => ({
  ...category,
  cover: isEquipmentCategory(category.key) ? category.key : 'mining-trucks' as const,
  count: productScopeCount(category.key, counts.value)
})))
const actions = { zh: '查看设备', en: 'View equipment', ru: 'Смотреть технику' }
const catalogLabels = { zh: '全部分类', en: 'All categories', ru: 'Все категории' }
const emptyLabels = { zh: '暂无产品', en: 'No products yet', ru: 'Товаров пока нет' }
const russianPlural = new Intl.PluralRules('ru')
const russianCountLabels = { one: 'позиция', few: 'позиции', many: 'позиций', other: 'позиции' }

function countLabel(count: number) {
  if (locale.value === 'zh') return '款设备'
  if (locale.value === 'en') return count === 1 ? 'listing' : 'listings'
  return russianCountLabels[russianPlural.select(count) as keyof typeof russianCountLabels]
}
</script>

<style scoped>
.equipment-section {
  padding: clamp(24px, 4vw, 52px) 0;
  background: var(--color-bg-page);
}

.category-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: clamp(10px, 1.6vw, 22px);
  list-style: none;
  margin-top: clamp(12px, 2vw, 24px);
}

.category-card {
  --category-surface: var(--color-bg-card);
  --category-ink: #303b42;
  --category-count-opacity: 0;
  height: 100%;
  display: grid;
  grid-template-rows: auto 1fr auto;
  gap: clamp(9px, 1.4vw, 20px);
  padding: clamp(10px, 1.7vw, 24px);
  text-decoration: none;
  text-align: center;
  color: var(--category-ink);
  background: var(--category-surface);
  box-shadow: 0 3px 18px rgb(36 37 35 / 8%);
  transition: background-color 180ms ease, color 180ms ease, box-shadow 180ms ease;
}

.category-card:focus-visible {
  --category-surface: #303b42;
  --category-ink: #f4f6f7;
  --category-count-opacity: 1;
  box-shadow: 0 6px 20px rgb(36 37 35 / 15%);
}

@media (hover: hover) {
  .category-card:hover {
    --category-surface: #303b42;
    --category-ink: #f4f6f7;
    --category-count-opacity: 1;
    box-shadow: 0 6px 20px rgb(36 37 35 / 15%);
  }
}

.category-figure {
  display: grid;
  place-items: center;
  height: clamp(64px, 8.5vw, 120px);
}

.category-empty {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: clamp(44px, 4vw, 56px);
  font-size: 13px;
}

.category-figure svg {
  width: min(78%, 156px);
  max-height: 100%;
}

.category-title {
  align-self: center;
  font-size: clamp(14px, 1.45vw, 21px);
  line-height: 1.25;
  font-weight: 700;
  overflow-wrap: anywhere;
}

.category-footer {
  display: grid;
  min-height: clamp(44px, 4vw, 56px);
}

.category-footer > span {
  grid-area: 1 / 1;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 0 7px;
  font-size: clamp(12px, 1.05vw, 15px);
  line-height: 1.2;
  transition: opacity 180ms ease;
}

.category-action {
  border: 1px solid var(--color-border-light);
  padding: 4px;
  opacity: calc(1 - var(--category-count-opacity));
}

.category-count {
  opacity: var(--category-count-opacity);
}

.category-count strong {
  color: #ffbf57;
  font-size: clamp(25px, 3vw, 46px);
  line-height: 1;
}

@media (prefers-reduced-motion: reduce) {
  .category-card, .category-footer > span {
    transition: none;
  }
}

@media (max-width: 920px) {
  .category-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
