<script setup lang="ts">
import { usePortalProducts, type PortalProduct } from '~/api/portalProducts'
import { productCategoryHref } from '~/composables/useProductCatalog'
import { productCategory, productCategoryName } from '~/config/productTaxonomy'
import { solutionCopy } from '~/config/solutionCopy'
import { solutionPlans } from '~/config/solutionPlans'
import type { PortalLocale } from '~/utils/portalLocale'

const props = defineProps<{ slug: string; locale: PortalLocale }>()
const plan = solutionPlans[props.slug]!
const copy = solutionCopy[props.slug]!
const labels = computed(() => ({
  zh: { guide: '作业方案与选型要点', products: '推荐产品', all: '精选', retry: '重新加载产品' },
  en: { guide: 'Workflow and equipment selection', products: 'Recommended products', all: 'Highlights', retry: 'Reload products' },
  ru: { guide: 'План работ и подбор оборудования', products: 'Рекомендуемая продукция', all: 'Подборка', retry: 'Загрузить снова' },
})[props.locale])
const catalog = usePortalProducts()
const { data, error, refresh } = await useAsyncData('solution-products:' + props.slug, async () => {
  const products = new Map((await catalog.list()).map(p => [p.id, p]))
  return plan.stages.map(({ ids }, index) => ({
    index,
    models: ids.map(id => products.get(id)).filter((p): p is PortalProduct => !!p),
  })).filter(group => group.models.length)
})
const active = ref(-1)
const note = computed(() => plan.stages[active.value]?.note?.[props.locale])
const models = computed(() => {
  const groups = data.value ?? []
  const selected = groups.find(g => g.index === active.value)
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
      <p>{{ plan.overview[locale] }}</p>
    </div>
    <div class="points">
      <NuxtLink v-for="(key, i) in copy.products" :key="key" :to="productCategoryHref(locale, key)">
        <h3>{{ productCategoryName(productCategory(key)!, locale) }} <StoryIcon name="arrow" /></h3>
        <p>{{ copy[locale][i + 1] }}</p>
      </NuxtLink>
    </div>
  </section>
  <section v-if="models.length || error" class="picks">
    <h2>{{ labels.products }}</h2>
    <button v-if="error" class="portal-btn" @click="refresh()">{{ labels.retry }}</button>
    <div v-else-if="data && data.length > 1" class="filters" :class="{ workflow: plan.stages.length > 6 }" role="group" :aria-label="labels.products">
      <button :aria-pressed="active === -1" @click="active = -1">{{ labels.all }}</button>
      <button v-for="group in data" :key="group.index" :aria-pressed="active === group.index"
        @click="active = group.index">{{ plan.stages[group.index]!.label[locale] }}</button>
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
