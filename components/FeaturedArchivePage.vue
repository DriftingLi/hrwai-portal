<template>
  <div class="portal-shell news-page">
    <header class="news-header">
      <h1>{{ title }}</h1>
      <p>{{ description }}</p>
    </header>
    <NewsArchive :category="category" />
  </div>
</template>

<script setup lang="ts">
import { categoryLabel } from '~/api/featured'
import { equipmentImage, heroEquipmentId } from '~/config/equipment'
import { usePortalAlternates } from '~/composables/usePortalAlternates'
import { usePortalLocale } from '~/composables/usePortalLocale'
import { useSiteLinks } from '~/composables/useSiteLinks'
import { useNewsCopy } from '~/composables/useNewsCopy'
import { archivePaths, portalLocales, type PortalLocale } from '~/utils/portalLocale'

const props = defineProps<{ category?: string }>()
const { site } = useSiteLinks()
const { archivePath, homePath, identity } = usePortalLocale()
const copy = useNewsCopy()
const title = computed(() => props.category ? categoryLabel(props.category) : identity.value.featured)
const description = computed(() => copy.value.archiveDescription)
const pagePath = computed(() => props.category ? archivePath.value + '/' + props.category : archivePath.value)
// 分类页也要声明三种语言成组（票 #67）：/news/<category>、/en/news/<category>、/ru/news/<category>
const categoryPaths = computed(() => Object.fromEntries(
  portalLocales.map(key => [key, `${archivePaths[key]}/${props.category}`])
) as Record<PortalLocale, string>)

useSeoMeta({
  title,
  description,
  ogTitle: title,
  ogDescription: description,
  ogType: 'website',
  ogUrl: () => site(pagePath.value),
  ogImage: site(equipmentImage(heroEquipmentId)),
  twitterCard: 'summary_large_image'
})

if (props.category) {
  usePortalAlternates(categoryPaths, categoryPaths.value.zh)
} else {
  usePortalAlternates(archivePaths, archivePaths.zh)
}

useHead(() => ({
  script: [{
    type: 'application/ld+json',
    textContent: JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: identity.value.name, item: site(homePath.value) },
        { '@type': 'ListItem', position: 2, name: identity.value.featured, item: site(archivePath.value) },
        ...(props.category
          ? [{ '@type': 'ListItem', position: 3, name: title.value, item: site(pagePath.value) }]
          : [])
      ]
    })
  }]
}))
</script>

<style scoped>
.news-page {
  padding-block: clamp(40px, 6vw, 84px);
}

.news-header {
  margin-bottom: 27px;
}

.news-header h1 {
  font-size: clamp(32px, 5vw, 58px);
  letter-spacing: -0.035em;
  font-weight: 700;
}

.news-header p {
  margin-top: 10px;
  color: var(--color-text-secondary);
}
</style>
