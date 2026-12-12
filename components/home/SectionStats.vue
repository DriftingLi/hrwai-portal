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
import { usePortalProducts } from '~/api/portalProducts'
import { productCatalogCategories, productScopeCount } from '~/config/productTaxonomy'
import { usePortalLocale } from '~/composables/usePortalLocale'
import { portalLocales } from '~/utils/portalLocale'

const { locale } = usePortalLocale()
// 与 SectionEquipment 共用同一 useAsyncData key，命中 SSR 缓存，不额外发请求。
const catalog = usePortalProducts()
const { data: counts, error: countsError } = await useAsyncData('portal-product-counts', catalog.counts, {
  default: () => ({} as Record<string, number>)
})

const statsCopy = {
  zh: {
    title: '我们能提供什么', categories: '设备类别', models: '设备型号', languages: '服务语言',
    categoryNote: '涵盖矿山设备、挖掘机、叉车及配件等。',
    modelNote: '目录中各类设备已收录的型号总数。',
    languageNote: '网站支持中文、英文和俄文。',
    unavailable: '型号数量暂时无法加载。'
  },
  en: {
    title: 'What we offer', categories: 'Equipment categories', models: 'Equipment models', languages: 'Service languages',
    categoryNote: 'Includes mining equipment, excavators, forklifts and parts.',
    modelNote: 'Total models listed across all catalog categories.',
    languageNote: 'Browse in Chinese, English or Russian.',
    unavailable: 'Model counts are temporarily unavailable.'
  },
  ru: {
    title: 'Что мы предлагаем', categories: 'Категории техники', models: 'Модели техники', languages: 'Языки обслуживания',
    categoryNote: 'В том числе горная техника, экскаваторы, погрузчики и запчасти.',
    modelNote: 'Общее число моделей во всех категориях каталога.',
    languageNote: 'Сайт доступен на китайском, английском и русском языках.',
    unavailable: 'Количество моделей временно недоступно.'
  }
}
const copy = computed(() => statsCopy[locale.value])

// 只统计真实数据：一级分类 + 型号总数；接口失败时型号数显示破折号，不编造数字。
const totalModels = computed(() =>
  productCatalogCategories.reduce((sum, category) => sum + productScopeCount(category.key, counts.value), 0)
)

const stats = computed(() => [
  { key: 'categories', label: copy.value.categories, value: String(productCatalogCategories.length), note: copy.value.categoryNote },
  { key: 'models', label: copy.value.models, value: countsError.value ? '—' : String(totalModels.value),
    note: countsError.value ? copy.value.unavailable : copy.value.modelNote },
  { key: 'languages', label: copy.value.languages, value: String(portalLocales.length), note: copy.value.languageNote }
])
const section = ref<HTMLElement>()
const progress = ref(1)
onMounted(() => {
  if (!section.value || !('IntersectionObserver' in window)) return
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  let frame = 0
  const observer = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return
    observer.disconnect()
    if (motion.matches) return
    const duration = parseFloat(getComputedStyle(section.value!).getPropertyValue('--duration-counter'))
    const start = performance.now()
    function step(now: number) {
      const t = motion.matches ? 1 : Math.min(1, Math.max(0, (now - start) / duration))
      progress.value = 1 - (1 - t) ** 3
      if (t < 1) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
  })
  observer.observe(section.value)
  onUnmounted(() => {
    observer.disconnect()
    cancelAnimationFrame(frame)
  })
})
</script>

<style scoped>
.section-stats__grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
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

@media (max-width: 620px) {
  .section-stats__grid {
    grid-template-columns: minmax(0, 1fr);
  }
  .portal-stat {
    grid-template-columns: 1fr auto;
    align-items: center;
  }
}
</style>
