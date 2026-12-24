<script setup lang="ts">
import { computed, ref } from 'vue'
import ProductCatalogModels from '../product/ProductCatalogModels.vue'
import StoryIcon from './StoryIcon.vue'
import { productCategoryHref } from '../../catalog/helpers'
import type { PortalProduct } from '../../catalog/types'
import type { PortalLocale } from '../../i18n/locale'
import type { SolutionGuideData } from './solution-guide-data'

const props = defineProps<{ data: SolutionGuideData; locale: PortalLocale }>()
const labels = computed(() => ({
  zh: { guide: '作业方案与选型要点', products: '推荐产品', all: '精选' },
  en: { guide: 'Workflow and equipment selection', products: 'Recommended products', all: 'Highlights' },
  ru: { guide: 'План работ и подбор оборудования', products: 'Рекомендуемая продукция', all: 'Подборка' },
})[props.locale])
const active = ref(-1)
const note = computed(() => props.data.groups.find(group => group.index === active.value)?.note)
const models = computed<PortalProduct[]>(() => {
  const groups = props.data.groups
  const selected = groups.find(group => group.index === active.value)
  if (selected) return selected.models
  const result: PortalProduct[] = []
  for (let i = 0; i < 3; i++) {
    for (const group of groups) {
      const model = group.models[i]
      if (model) result.push(model)
    }
  }
  return result.slice(0, 6)
})
</script>

<template>
  <section class="guide">
    <div class="overview">
      <h2>{{ labels.guide }}</h2>
      <p>{{ data.overview }}</p>
    </div>
    <div class="points">
      <a v-for="point in data.points" :key="point.key" :href="productCategoryHref(locale, point.key)">
        <h3>{{ point.title }} <StoryIcon name="arrow" /></h3>
        <p>{{ point.description }}</p>
      </a>
    </div>
  </section>
  <section v-if="models.length" class="picks">
    <h2>{{ labels.products }}</h2>
    <div v-if="data.groups.length > 1" class="filters" :class="{ workflow: data.workflow }" role="group" :aria-label="labels.products">
      <button :aria-pressed="active === -1" @click="active = -1">{{ labels.all }}</button>
      <button v-for="group in data.groups" :key="group.index" :aria-pressed="active === group.index"
        @click="active = group.index">{{ group.label }}</button>
    </div>
    <p v-if="note" class="stage-note" aria-live="polite">{{ note }}</p>
    <ProductCatalogModels v-if="models.length" :models="models" :locale="locale" />
  </section>
</template>

<style scoped>
.guide { margin:clamp(36px,5vw,76px) auto; }
.overview { display:grid; grid-template-columns:minmax(0,1fr) minmax(0,2fr); gap:5%; align-items:start; }
h2 { margin:0; font-size:clamp(26px,2.5vw,40px); line-height:1.25; }
h2:after { content:''; display:block; width:48px; height:3px; background:var(--color-primary-600); margin-top:18px; }
p { line-height:1.85; color:#38534c; margin:0; }
.overview p { font-size:clamp(17px,1.35vw,21px); }
.points { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:20px; margin-top:32px; }
.points a { padding:clamp(20px,2vw,32px); background:#f2f7f5; border-top:3px solid var(--color-primary-600); }
.points a:hover, .points a:focus-visible { background:#e4f2eb; }
h3 { display:flex; align-items:center; justify-content:space-between; gap:12px; margin:0 0 12px; font-size:clamp(19px,1.5vw,24px); color:var(--color-primary-700); }
h3 svg { flex:none; }
.picks { text-align:center; margin-block:clamp(52px,6vw,96px); }
.stage-note { max-width: 760px; margin: 0 auto 32px; font-size: 17px; text-wrap: pretty; }
.picks h2:after { margin:18px auto 30px; }
.filters { display:flex; justify-content:center; flex-wrap:wrap; gap:8px; margin-bottom:28px; }
.filters button { font:inherit; font-weight:600; color:#224037; padding:10px 22px; background:#f1f5f3; border:0; border-radius:4px; cursor:pointer; }
.workflow { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); max-width:1060px; margin-inline:auto; }
.workflow button { padding-inline:12px; overflow-wrap:anywhere; text-wrap:balance; }
.filters button:hover { background:#deeee6; }
.filters button[aria-pressed=true] { color:white; background:var(--color-primary-700); }
.picks :deep(.model-list) { grid-template-columns:repeat(3,minmax(0,1fr)); text-align:left; max-width:1200px; margin-inline:auto; }
@media(max-width:900px) {
  .workflow { grid-template-columns:repeat(2,minmax(0,1fr)); }
  .overview, .points { grid-template-columns:1fr; gap:16px; }
  .picks :deep(.model-list) { grid-template-columns:repeat(2,minmax(0,1fr)); }
  .filters button { padding:10px 14px; font-size:15px; }
}
@media(max-width:600px) {
  .picks :deep(.model-list) { --catalog-thumbnail-size:145px; row-gap:24px; }
  .picks :deep(.model-image) { width:100%; aspect-ratio:1.4; }
  .picks :deep(.model-info h3) { font-size:15px; }
  .picks :deep(.model-info .model-meta) { font-size:13px; }
}
</style>