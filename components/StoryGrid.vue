<script setup lang="ts">
import { productCategory, productCategoryName } from '~/config/productTaxonomy'
import { productPath, productCategoryPath } from '~/utils/portalLocale'
import {
  storyInfo,
  storyURL,
  storyLabels,
  storyMedia,
  countryName,
  storyType,
  type Stories,
  type Story,
} from '~/utils/showcase'
const props = defineProps<{ items: Story[]; industries: Stories['industries'] }>()
const { locale } = usePortalLocale()
const labels = computed(() => storyLabels(locale.value))
const cards = computed(() =>
  props.items.map((s) => {
    const info = storyInfo(s, locale.value),
      cover = info.media(s.data.cover)
    const video = Object.values(s.media).find((m) => m.video)
    return {
      s,
      cover,
      info,
      video,
      url: storyURL(locale.value, s.kind, s.data.slug),
      industries: props.industries
        .filter((i) => s.data.industries?.includes(i.id))
        .map((i) => i.names[locale.value] || i.names.zh)
        .join(' · '),
    }
  }),
)
function category(k: string) {
  const c = productCategory(k)
  return c ? productCategoryName(c, locale.value) : k
}
</script>
<template>
  <div class="stories">
    <article v-for="{ s, cover, info, url, video, industries } in cards" :key="s.code" :class="s.kind">
      <NuxtLink :to="url" class="photo" tabindex="-1" :aria-label="info.title">
        <StoryPhoto
          :src="storyMedia(cover)"
          :label="info.title"
          :retry="labels.retry"
          loading="lazy"
          :style="{ objectPosition: '50% ' + (s.media[cover]?.focus ?? 50) + '%' }"
        />
        <span v-if="s.kind === 'case'">{{ storyType(s.data.type, locale) }}</span>
        <b v-if="video"
          >▶ {{ Math.floor(video.duration / 60) }}:{{
            String(Math.floor(video.duration % 60)).padStart(2, '0')
          }}</b
        >
      </NuxtLink>
      <div class="caption">
        <h3>
          <NuxtLink :to="url">{{ info.title }} <span>↗</span></NuxtLink>
        </h3>
        <p v-if="s.kind === 'case'">
          {{ [countryName(s.data.country, locale), industries].filter(Boolean).join(' · ') }}
        </p>
        <div class="tags">
          <NuxtLink v-for="key in s.data.categories" :key="key" :to="productCategoryPath(locale, key)">{{
            category(key)
          }}</NuxtLink>
        </div>
        <div v-if="s.kind === 'case' && s.models.length" class="tags models">
          <NuxtLink v-for="p in s.models.slice(0, 2)" :key="p.id" :to="productPath(locale, p.id)">{{
            p.model_i18n?.[locale] || p.model || p.name[locale]
          }}</NuxtLink
          ><span v-if="s.models.length > 2">+{{ s.models.length - 2 }}</span>
        </div>
      </div>
    </article>
  </div>
</template>
<style scoped>
.stories {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: clamp(16px, 2vw, 32px);
}
article {
  position: relative;
  overflow: hidden;
  border-radius: 14px;
  background: white;
  box-shadow: 0 6px 28px #123c3112;
  display: flex;
  flex-direction: column;
  overflow-wrap: anywhere;
}
.photo {
  display: block;
  aspect-ratio: 16/9;
  position: relative;
  overflow: hidden;
  background: #15322b;
}
.photo img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.45s;
}
article:hover img {
  transform: scale(1.04);
}
.photo span,
.photo b {
  position: absolute;
  color: white;
  font-size: 14px;
  border-radius: 5px;
  padding: 5px 12px;
}
.photo span {
  top: 16px;
  left: 16px;
  background: var(--color-primary-600);
}
.photo b {
  bottom: 16px;
  right: 16px;
  background: #0009;
}
.caption {
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  flex: 1;
}
h3 {
  font-size: clamp(20px, 1.55vw, 26px);
  line-height: 1.35;
  margin: 0;
}
a {
  color: inherit;
  text-decoration: none;
}
h3 span {
  float: right;
  transition: transform 0.25s;
}
article:hover h3 span {
  transform: translate(3px, -3px);
}
.tags {
  display: flex;
  gap: 8px 16px;
  flex-wrap: wrap;
  font-size: 15px;
}
.tags a:hover {
  text-decoration: underline;
}
.models {
  margin-top: auto;
  color: var(--color-primary-700);
  font-weight: 600;
}
.solution .photo {
  aspect-ratio: 4/3;
  flex: 1;
}
.solution .caption {
  position: absolute;
  bottom: 0;
  width: 100%;
  color: white;
  padding-top: 28%;
  background: linear-gradient(transparent, #031e18f5);
  pointer-events: none;
}
.solution a {
  pointer-events: auto;
}
.solution h3,.solution h3 a{color:white}
.solution h3 {
  font-size: clamp(23px, 2vw, 32px);
}
@media (max-width: 1199px) {
  .stories {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
@media (max-width: 767px) {
  .stories {
    grid-template-columns: 1fr;
  }
}
</style>
