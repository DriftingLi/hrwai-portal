<template>
  <section id="featured" class="featured-section" aria-labelledby="featured-title">
    <div class="portal-shell">
      <header class="portal-section-heading">
        <h2 id="featured-title">{{ identity.featured }}</h2>
        <NuxtLink :to="archivePath" class="portal-text-link">
          {{ copy.viewAll }} <span aria-hidden="true">→</span>
        </NuxtLink>
      </header>
      <div v-if="featuredData?.items.length" class="portal-news-grid">
        <NewsCard v-for="item in featuredData.items" :key="item.content_id" :item="item" />
      </div>
      <p v-else class="portal-empty">
        {{ featuredError ? copy.unavailable : copy.empty }}
      </p>
    </div>
  </section>
</template>

<script setup lang="ts">
import { useFeaturedApi } from '~/composables/useFeaturedApi'
import { useNewsCopy } from '~/composables/useNewsCopy'
import { usePortalLocale } from '~/composables/usePortalLocale'

const { archivePath, identity, locale } = usePortalLocale()
const copy = useNewsCopy()
const { getPublicList } = useFeaturedApi()
const { data: featuredData, error: featuredError } = await useAsyncData(
  () => 'featured-home-' + locale.value,
  () => getPublicList({ page: 1, page_size: 6, language: locale.value })
)
</script>

<style scoped>
.featured-section {
  padding: clamp(40px, 5.6vw, 82px) 0;
  border-top: 1px solid var(--color-border);
}

.portal-section-heading {
  margin-bottom: 22px;
}
</style>
