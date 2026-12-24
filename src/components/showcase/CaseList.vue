<script setup lang="ts">
import { computed } from 'vue'
import StoryIcon from './StoryIcon.vue'
import { storyInfo, storyMediaUrl, storyURL, type Story } from '../../content/showcase'
import type { PortalLocale } from '../../i18n/locale'
import type { MediaBases } from '../../media/resolve-media'

const props = defineProps<{ items: Story[]; locale: PortalLocale; bases: MediaBases }>()
const details = { zh: '查看详情', en: 'View details', ru: 'Подробнее' } as const
const rows = computed(() => props.items.map(item => {
  const info = storyInfo(item, props.locale)
  const cover = info.media(item.data.cover)
  return {
    url: storyURL(props.locale, 'case', item.data.slug),
    title: info.title,
    summary: info.summary,
    cover,
    focus: item.media?.[cover]?.focus ?? 50,
  }
}))
</script>

<template>
  <ul class="stories case-list">
    <li v-for="row in rows" :key="row.url">
      <a :href="row.url" class="case-row">
        <div v-if="row.cover" class="photo">
          <img
            :src="storyMediaUrl(row.cover, 'thumb.jpg', bases)"
            :srcset="storyMediaUrl(row.cover, 'thumb.jpg', bases) + ' 640w, ' + storyMediaUrl(row.cover, 'detail.jpg', bases) + ' 1440w'"
            sizes="(max-width: 720px) 94vw, 32vw"
            :style="{ objectPosition: '50% ' + row.focus + '%' }"
            alt="" loading="lazy"
          />
        </div>
        <div class="copy">
          <h2>{{ row.title }}</h2>
          <p v-if="row.summary">{{ row.summary }}</p>
          <span>{{ details[locale] }} <StoryIcon name="arrow" /></span>
        </div>
      </a>
    </li>
  </ul>
</template>

<style scoped>
.case-list {
  display: grid;
  gap: clamp(18px, 2vw, 30px);
  margin: 0;
  padding: 0;
  list-style: none;
}
.case-row {
  display: flex;
  background: #f3f5f5;
  color: #233339;
  text-decoration: none;
  transition: background-color .28s;
}
.photo {
  position: relative;
  flex: 0 0 31%;
  aspect-ratio: 1.6;
  overflow: hidden;
}
.photo img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform .45s;
}
.copy {
  align-self: center;
  padding: clamp(26px, 2.5vw, 44px) clamp(28px, 4vw, 68px);
  overflow-wrap: anywhere;
}
.copy h2 {
  margin: 0;
  font-size: clamp(22px, 1.9vw, 30px);
  line-height: 1.4;
  text-align: left;
}
.copy p {
  margin: 14px 0 24px;
  font-size: 16px;
  line-height: 1.85;
  color: #374b50;
}
.copy span {
  display: inline-flex;
  align-items: center;
  gap: 24px;
  padding: 9px 20px;
  font-size: 14px;
  font-weight: 600;
  border: 1px solid;
  color: #006849;
  transition: opacity .2s;
}
.case-row:is(:hover, :focus-visible) {
  background: #d9f4e7;
}
@media (hover: hover) and (pointer: fine) {
  .case-row:not(:hover, :focus-visible) .copy span { opacity: 0; }
}
.case-row:is(:hover, :focus-visible) img { transform: scale(1.04); }
@media (max-width: 720px) {
  .case-row { display: block; }
  .copy { padding: 22px; }
  .copy p { font-size: 15px; margin: 10px 0 18px; }
}
@media (prefers-reduced-motion: reduce) {
  .case-row, .photo img, .copy span { transition: none; }
  .case-row:is(:hover, :focus-visible) img { transform: none; }
}
</style>