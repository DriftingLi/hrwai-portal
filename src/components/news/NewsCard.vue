<template>
  <article class="news-card">
    <a :href="featuredArticlePath(item)" class="news-card__link">
      <div class="news-card__media" aria-hidden="true">
        <img v-if="item.cover_image" :src="resolveFileUrl(item.cover_image)" alt="" loading="lazy" decoding="async" />
      </div>
      <div class="news-card__body">
        <div v-if="label || item.published_at" class="news-card__meta">
          <span v-if="label">{{ label }}</span>
          <time v-if="item.published_at" :datetime="item.published_at">{{ formatDate(item.published_at) }}</time>
        </div>
        <h3 class="news-card__title">{{ item.title }}</h3>
        <p v-if="item.summary" class="news-card__summary">{{ item.summary }}</p>
      </div>
    </a>
  </article>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { featuredArticleCategoryLabel, featuredArticlePath, type FeaturedContent } from '../../content/featured'
import { formatDate } from '../../i18n/format-date'
import { resolveFileUrl } from '../../media/file-url'

const props = defineProps<{ item: FeaturedContent }>()
const label = computed(() => featuredArticleCategoryLabel(props.item))
</script>

<style scoped>
.news-card {
  border: 1px solid var(--color-border);
  background: var(--color-bg-card);
}
.news-card__link {
  display: flex;
  flex-direction: column;
  height: 100%;
}
.news-card__link:hover .news-card__title { color: var(--color-primary-700); }
.news-card__media {
  position: relative;
  flex: none;
  aspect-ratio: 3 / 2;
  overflow: hidden;
  background: var(--surface-card-alt);
}
.news-card__media img {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.news-card__body { padding: clamp(14px, 2vw, 23px); }
.news-card__title,
.news-card__summary {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  overflow: hidden;
  overflow-wrap: anywhere;
}
.news-card__title {
  font-size: 19px;
  line-height: 1.25;
  -webkit-line-clamp: 2;
}
@media (min-width: 521px) {
  .news-card__title { min-height: 2.5em; }
}
.news-card__summary {
  margin-top: 9px;
  color: var(--color-text-secondary);
  font-size: 14px;
  -webkit-line-clamp: 3;
}
.news-card__meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 3px 12px;
  margin-bottom: 8px;
  color: var(--color-text-secondary);
  font-size: 12px;
}
.news-card__meta span {
  color: var(--color-primary-700);
  font-weight: 600;
}
</style>