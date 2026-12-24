<template>
  <section ref="section" class="home-section section-stats" aria-labelledby="stats-title">
    <div class="portal-shell">
      <h2 id="stats-title" class="section-stats__title">{{ copy.title }}</h2>
      <dl class="section-stats__grid">
        <div v-for="stat in stats" :key="stat.key" class="portal-stat">
          <dt class="portal-stat__label">{{ stat.label }}</dt>
          <dd class="portal-stat__value" :aria-label="stat.value">{{ stat.value === '—' ? stat.value : Math.round(Number(stat.value) * progress) }}</dd>
          <dd class="section-stats__note">{{ stat.note }}</dd>
        </div>
      </dl>
    </div>
  </section>
</template>

<script setup lang="ts">
// 首页统计（Vue island，client:visible）：数字全部来自构建期 props.counts，不再请求首页目录接口。
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { productCatalogCategories, productScopeCount } from '../../catalog/taxonomy'
import type { PortalLocale } from '../../i18n/locale'

const props = defineProps<{ locale: PortalLocale; counts: Record<string, number> }>()

const statsCopy = {
  zh: {
    title: '我们能提供什么', categories: '设备类别', models: '设备型号',
    partsCategories: '配件类别', partsModels: '配件型号',
    categoryNote: '涵盖叉车、工程机械和矿山设备。',
    modelNote: '已收录的整机型号总数。',
    partsCategoryNote: '包括叉车配件、属具及附件、工具耗材。',
    partsModelNote: '已收录的配件、属具及工具型号总数。'
  },
  en: {
    title: 'What we offer', categories: 'Equipment categories', models: 'Equipment models',
    partsCategories: 'Parts categories', partsModels: 'Parts models',
    categoryNote: 'Forklifts, construction machinery and mining equipment.',
    modelNote: 'Total equipment models in the catalog.',
    partsCategoryNote: 'Forklift parts, attachments, tools and consumables.',
    partsModelNote: 'Total parts, attachment and tool models in the catalog.'
  },
  ru: {
    title: 'Что мы предлагаем', categories: 'Категории техники', models: 'Модели техники',
    partsCategories: 'Категории запчастей', partsModels: 'Модели запчастей',
    categoryNote: 'Вилочные погрузчики, строительная и горная техника.',
    modelNote: 'Всего моделей техники в каталоге.',
    partsCategoryNote: 'Запчасти для погрузчиков, навесное оборудование, инструменты и расходные материалы.',
    partsModelNote: 'Всего моделей запчастей, навесного оборудования и инструментов в каталоге.'
  }
} as const
const copy = computed(() => statsCopy[props.locale])
const equipment = productCatalogCategories.filter(category => category.parent !== 'parts-tools')
const parts = productCatalogCategories.filter(category => category.parent === 'parts-tools')

function modelTotal(categories: typeof productCatalogCategories) {
  return String(categories.reduce((sum, category) => sum + productScopeCount(category.key, props.counts), 0))
}

const stats = computed(() => [
  { key: 'categories', label: copy.value.categories, value: String(equipment.length), note: copy.value.categoryNote },
  { key: 'models', label: copy.value.models, value: modelTotal(equipment), note: copy.value.modelNote },
  { key: 'partsCategories', label: copy.value.partsCategories, value: String(parts.length), note: copy.value.partsCategoryNote },
  { key: 'partsModels', label: copy.value.partsModels, value: modelTotal(parts), note: copy.value.partsModelNote }
])

const section = ref<HTMLElement | null>(null)
const progress = ref(1)
let observer: IntersectionObserver | undefined
let frame = 0
let mounted = false

onMounted(() => {
  mounted = true
  if (!section.value || typeof IntersectionObserver === 'undefined') return
  const motion = typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-reduced-motion: reduce)') : undefined
  observer = new IntersectionObserver(entries => {
    if (mounted && entries.some(entry => entry.isIntersecting)) {
      observer?.disconnect()
      if (motion?.matches) return
      const duration = parseFloat(getComputedStyle(section.value!).getPropertyValue('--duration-counter')) || 900
      const start = performance.now()
      function step(now: number) {
        const t = motion?.matches ? 1 : Math.min(1, Math.max(0, (now - start) / duration))
        progress.value = 1 - (1 - t) ** 3
        if (t < 1) frame = requestAnimationFrame(step)
      }
      frame = requestAnimationFrame(step)
    }
  })
  observer.observe(section.value)
})

onUnmounted(() => {
  mounted = false
  observer?.disconnect()
  cancelAnimationFrame(frame)
})
</script>

<style scoped>
.section-stats__grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: clamp(16px, 3vw, 40px);
  margin-top: clamp(20px, 3vw, 36px);
}
.section-stats__grid > div {
  align-content: start;
  padding-top: 24px;
  border-top: 1px solid var(--color-border);
}
.section-stats__note {
  grid-column: 1 / -1;
  margin-top: 8px;
  color: var(--color-text-secondary);
  font-size: 14px;
}
@media (max-width: 900px) {
  .section-stats__grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 480px) {
  .section-stats__grid { grid-template-columns: minmax(0, 1fr); }
  .portal-stat { grid-template-columns: 1fr auto; align-items: center; }
}
</style>