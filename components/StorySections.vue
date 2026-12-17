<script setup lang="ts">
import { storyURL, storyLabels, type Stories, type Story, type Kind } from '~/utils/showcase'
const props = defineProps<{ product?: string; story?: Story }>()
const { locale } = usePortalLocale()
const labels = computed(() => storyLabels(locale.value))
const url = computed(
  () =>
    '/api/portal/' +
    (props.product
      ? 'products/' + encodeURIComponent(props.product) + '/related'
      : props.story
        ? 'solutions?related=' + props.story.code
        : 'showcase-featured'),
)
const { data } = await useFetch<{ data: Stories }>(url, { retry: 0, timeout: 3500 })
const groups = computed(() =>
  (['solution', 'case'] as Kind[])
    .map((kind) => ({
      kind,
      items:
        data.value?.data?.items?.filter((i) => i.kind === kind)
          .slice(0, !props.product && !props.story && kind === 'solution' ? 6 : 3) || [],
    }))
    .filter((g) => g.items.length),
)
</script>
<template>
  <template v-for="g in groups" :key="g.kind">
    <section class="stories-section">
      <header>
        <h2>{{ labels[g.kind] }}</h2>
        <NuxtLink :to="storyURL(locale, g.kind)">{{ labels.more }} →</NuxtLink>
      </header>
      <StoryGrid :items="g.items" :industries="data?.data?.industries || []" />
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
</style>
