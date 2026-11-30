<template>
  <section id="featured" class="featured-section" aria-labelledby="featured-title">
    <div class="portal-shell">
      <header class="portal-section-heading">
        <h2 id="featured-title">{{ identity.featured }}</h2>
        <NuxtLink :to="archivePath" class="portal-text-link">
          {{ copy.viewAll }} <span aria-hidden="true">→</span>
        </NuxtLink>
      </header>
      <FeaturedCarousel v-if="featuredData?.items.length" :items="featuredData.items" />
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
  padding: clamp(22px, 3vw, 42px) 0;
  border-top: 1px solid var(--color-border);
}

.portal-section-heading {
  margin-bottom: 12px;
}

.portal-section-heading h2 {
  font-size: clamp(21px, 2.4vw, 32px);
}
</style>
