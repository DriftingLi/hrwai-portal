<script setup lang="ts">
import { storyURL, storyLabels, type Stories, type Story, type Kind } from '~/utils/showcase'
import { solutionPlans } from '~/config/solutionPlans'
import { solutions } from '~/utils/staticSolutions'
import { productCategoryContains } from '~/config/productTaxonomy'
const props = defineProps<{ deferCases?: boolean; product?: string; category?: string; story?: Story }>()
const { locale } = usePortalLocale()
const labels = computed(() => storyLabels(locale.value))
const solutionLayout = computed(() => {
  if (props.story?.kind === 'solution') return 'related' as const
  return !props.story && !props.product
})
const url = computed(
  () =>
    '/api/portal/' +
    (props.product
      ? 'products/' + encodeURIComponent(props.product) + '/related'
      : props.story
        ? props.story.kind === 'solution'
          ? 'cases?industry=' + props.story.code
          : 'cases?related=' + encodeURIComponent(props.story.code)
        : 'showcase-featured'),
)
const { data } = await useFetch<{ data: Stories }>(url, {
  lazy: props.deferCases, server: !props.deferCases && props.story?.kind !== 'solution', retry: 0, timeout: 3500,
})
const groups = computed(() => {
  const groups: { kind: Kind; items: Story[] }[] = []
  const items = solutions.filter(s => {
    if (props.story) return props.story.kind === 'case' && props.story.data.industries?.includes(s.code)
    if (props.product) return props.category && s.data.categories.some(c => productCategoryContains(c, props.category!))
    return true
  })
  if (items.length) groups.push({ kind: 'solution', items: items.slice(0, props.story || props.product ? 3 : 8) })
  const cases = data.value?.data?.items?.filter(i => i.kind === 'case').slice(0, 3)
  if (cases?.length) groups.push({ kind: 'case', items: cases })
  if (props.story?.kind === 'solution') {
    const related = solutionPlans[props.story.code]!.related
    groups.push({ kind: 'solution', items: related.map(id => solutions.find(s => s.code === id)!) })
  }
  return groups
})
</script>
<template>
  <template v-for="g in groups" :key="g.kind">
    <section class="stories-section" :class="g.kind">
      <header>
        <h2>{{ g.kind === 'solution' && story?.kind === 'solution' ? labels.relatedSolutions : labels[g.kind] }}</h2>
      </header>
      <StoryGrid
        :items="g.items"
        :industries="data?.data?.industries || []"
        :mosaic="g.kind === 'solution' && solutionLayout"
      />
      <NuxtLink class="all" :to="storyURL(locale, g.kind)"
        >{{ labels.more }} <StoryIcon name="arrow"
      /></NuxtLink>
    </section>
  </template>
</template>
<style scoped>
.stories-section {
  width: min(92%, 1440px);
  margin: clamp(48px, 6vw, 100px) auto;
}
header {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  align-items: baseline;
  margin-bottom: 28px;
  flex-wrap: wrap;
}
h2 {
  font-size: clamp(28px, 3vw, 44px);
  line-height: 1.15;
  margin: 0;
}
a {
  color: var(--color-primary-700);
  font-weight: 600;
}

header {
  justify-content: center;
  margin-bottom: 38px;
  text-align: center;
}
h2:after {
  content: '';
  display: block;
  width: 48px;
  height: 3px;
  margin: 18px auto 0;
  background: var(--color-primary-600);
}
.all {
  width: fit-content;
  display: flex;
  gap: 16px;
  align-items: center;
  margin: 36px auto 0;
  border: 1px solid currentColor;
  border-radius: 4px;
  padding: 12px 30px;
}
.all:hover {
  background: var(--color-primary-700);
  color: white;
}
.case {
  background: #f5f7f6;
  box-shadow: 0 0 0 100vmax #f5f7f6;
  clip-path: inset(0 -100vmax);
  padding-block: clamp(44px, 6vw, 92px);
  margin-block: 0;
}
</style>
