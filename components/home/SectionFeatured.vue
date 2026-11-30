<template>
  <section id="featured" class="featured-section" aria-labelledby="featured-title">
    <div class="portal-shell">
      <header class="portal-section-heading">
        <h2 id="featured-title">{{ identity.featured }}</h2>
        <NuxtLink :to="archivePath" class="portal-text-link">
          {{ isEnglish ? 'View all news' : '查看全部资讯' }} <span aria-hidden="true">→</span>
        </NuxtLink>
      </header>
      <div v-if="items.length" class="portal-news-grid">
        <NewsCard v-for="item in items" :key="item.content_id" :item="item" />
      </div>
      <p v-else class="portal-empty">
        {{ unavailable
          ? (isEnglish ? 'News is temporarily unavailable.' : '资讯暂时无法加载。')
          : (isEnglish ? 'No news has been published yet.' : '暂无已发布资讯。') }}
      </p>
    </div>
  </section>
</template>

<script setup lang="ts">
import type { FeaturedContent } from '~/api/featured'
import { usePortalLocale } from '~/composables/usePortalLocale'

defineProps<{ items: FeaturedContent[]; unavailable: boolean }>()
const { archivePath, identity, isEnglish } = usePortalLocale()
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
