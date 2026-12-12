<template>
  <section id="featured" class="home-section featured-section" aria-labelledby="featured-title">
    <div class="portal-shell">
      <header class="portal-section-heading">
        <h2 id="featured-title">{{ identity.featured }}</h2>
        <NuxtLink :to="archivePath" class="portal-text-link">
          {{ copy.viewAll }} <span aria-hidden="true">→</span>
        </NuxtLink>
      </header>
      <FeaturedCarousel v-if="featuredData?.items.length" :items="featuredData.items" />
      <p v-else class="portal-empty" role="status">
        {{ featuredError ? copy.unavailable : copy.empty }}
        <button v-if="featuredError || status === 'pending'" class="portal-btn" :disabled="status === 'pending'" @click="refresh()">
          {{ retry[locale] }} <span class="portal-btn__arrow" aria-hidden="true">→</span>
        </button>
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
const retry = { zh: '重新加载', en: 'Retry', ru: 'Повторить' }
const { data: featuredData, error: featuredError, refresh, status } = await useAsyncData(
  () => 'featured-home-' + locale.value,
  () => getPublicList({ page: 1, page_size: 6, language: locale.value })
)
</script>

<style scoped>
.featured-section { background: var(--surface-card-alt); }
.portal-empty { display: flex; gap: 16px; flex-wrap: wrap; align-items: center; justify-content: space-between; }
</style>
