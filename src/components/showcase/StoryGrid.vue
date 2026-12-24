<script setup lang="ts">
import { computed } from 'vue'
import StoryIcon from './StoryIcon.vue'
import StoryPhoto from './StoryPhoto.vue'
import { productCategoryHref } from '../../catalog/helpers'
import { productCategory, productCategoryName } from '../../catalog/taxonomy'
import { solutionTile } from '../../content/solution-tiles'
import { countryName, storyInfo, storyLabels, storyMediaUrl, storyType, storyURL, type Story } from '../../content/showcase'
import { productPath, type PortalLocale } from '../../i18n/locale'
import type { MediaBases } from '../../media/resolve-media'
import type { RawIndustry } from '../../snapshot/schema'

const props = defineProps<{ items: Story[]; industries: RawIndustry[]; mosaic?: boolean | 'related'; locale: PortalLocale; bases: MediaBases }>()
const labels = computed(() => storyLabels(props.locale))
const relatedLayout = [
  { tone: 'scene', size: 'tall' },
  { tone: 'light' },
  { tone: 'scene', size: 'tall' },
  { tone: 'green' },
  { tone: 'scene', size: 'wide' },
  { tone: 'dark' },
] as const
const cards = computed(() =>
  props.items.map((s, index) => {
    const info = storyInfo(s, props.locale)
    const cover = info.media(s.data.cover)
    const tile = s.kind === 'solution' ? solutionTile(s.data.industries) : undefined
    const video = Object.values(s.media || {}).find(m => m.video)
    const coverThumb = storyMediaUrl(cover, 'thumb.jpg', props.bases)
    const coverDetail = storyMediaUrl(cover, 'detail.jpg', props.bases)
    return {
      s,
      tile,
      layout: props.mosaic === 'related' ? relatedLayout[index] : tile,
      title: tile?.names[props.locale] ?? info.title,
      categories: tile?.categories ?? s.data.categories,
      cover,
      coverThumb,
      coverDetail,
      video,
      url: storyURL(props.locale, s.kind, s.data.slug),
      industries: props.industries
        .filter(i => s.data.industries?.includes(i.id))
        .map(i => i.names[props.locale] || i.names.zh)
        .join(' · '),
    }
  }),
)
function category(k: string) {
  const c = productCategory(k)
  return c ? productCategoryName(c, props.locale) : k
}
</script>

<template>
  <div class="stories" :class="{ mosaic }">
    <article
      v-for="{ s, cover, coverThumb, coverDetail, title, categories, url, video, industries, tile, layout } in cards"
      :key="s.code"
      :class="[s.kind, mosaic && (layout?.tone ?? 'scene'), mosaic && layout?.size]"
    >
      <a :href="url" class="photo" tabindex="-1" :aria-label="title">
        <StoryPhoto
          v-if="!mosaic || !layout || layout.tone === 'scene'"
          :src="tile?.cover ?? coverThumb"
          :label="title"
          :retry="labels.retry"
          loading="lazy"
          :srcset="tile ? undefined : coverThumb + ' 640w, ' + coverDetail + ' 1440w'"
          sizes="(min-width:1200px) 450px,(min-width:768px) 46vw,92vw"
          :style="{ objectPosition: tile?.position ?? ('50% ' + (s.media?.[cover]?.focus ?? 50) + '%') }"
        />
        <span v-if="s.kind === 'case'">{{ storyType(s.data.type, locale) }}</span>
        <i v-if="video"><StoryIcon name="play" /></i><b v-if="video">
          {{ Math.floor(video.duration / 60) }}:{{
            String(Math.floor(video.duration % 60)).padStart(2, '0')
          }}
        </b>
      </a>
      <div class="caption">
        <h3>
          <a :href="url">{{ title }} <StoryIcon v-if="!mosaic" name="arrow" /></a>
        </h3>
        <p v-if="s.kind === 'case'">
          <span v-if="s.data.country"><StoryIcon name="pin" />{{ countryName(s.data.country, locale) }}</span><span v-if="industries"><StoryIcon name="industry" />{{ industries }}</span>
        </p>
        <div class="tags">
          <a v-for="key in categories" :key="key" :href="productCategoryHref(locale, key)">
            {{ category(key) }}
          </a>
        </div>
        <div v-if="s.kind === 'case' && s.models?.length" class="tags models">
          <a v-for="p in s.models.slice(0, 2)" :key="p.id" :href="productPath(locale, p.id)">
            {{ p.model_i18n?.[locale] || p.model || p.name[locale] }}
          </a><span v-if="s.models.length > 2">+{{ s.models.length - 2 }}</span>
        </div>
      </div>
    </article>
  </div>
</template>

<style scoped>
.stories {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: clamp(20px, 2vw, 32px);
  --green: var(--color-primary-700);
}
article {
  position: relative;
  isolation: isolate;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border-radius: 6px;
  overflow-wrap: anywhere;
  background: white;
}
.photo {
  display: block;
  position: relative;
  overflow: hidden;
  background: #173e31;
  aspect-ratio: 16/9;
}
.photo img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.45s;
}
.photo:has(.retry-photo) i { display: none; }
.photo span,
.photo b {
  position: absolute;
  padding: 6px 12px;
  font-size: 14px;
  font-weight: 550;
  color: white;
}
.photo span {
  left: 0;
  top: 0;
  background: var(--green);
}
.photo b {
  bottom: 12px;
  right: 12px;
  display: flex;
  align-items: center;
  gap: 8px;
  background: #071812b8;
  border-radius: 3px;
}
.photo i {
  position: absolute;
  inset: 0;
  margin: auto;
  display: grid;
  place-items: center;
  border: 1px solid #fffc;
  border-radius: 50%;
  width: 54px;
  height: 54px;
  color: white;
  background: #06201f77;
  font-size: 20px;
}
.caption {
  padding: 22px;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 12px;
}
h3 {
  margin: 0;
  font-size: clamp(21px, 1.65vw, 26px);
  line-height: 1.36;
}
h3 a {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  color: inherit;
}
h3 svg {
  flex: none;
  transition: transform 0.3s;
}
p,
p span,
.tags {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  margin: 0;
}
p {
  gap: 16px;
  color: #586862;
  font-size: 15px;
}
p:empty,
.tags:empty {
  display: none;
}
.tags a {
  display: inline-flex;
  align-items: center;
  position: relative;
  font-size: 15px;
  color: inherit;
}
.tags a + a:before {
  content: '';
  height: 12px;
  border-left: 1px solid;
  margin-right: 8px;
  opacity: 0.5;
}
.tags a:hover {
  text-decoration: underline;
  text-underline-offset: 4px;
}
.case {
  border: 1px solid #dfe7e3;
}
.case h3 a {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
  padding-right: 32px;
  position: relative;
}
.case h3 svg {
  position: absolute;
  right: 5px;
  top: 0;
  color: var(--green);
}
.models {
  margin-top: auto;
  border-top: 1px solid #e2e6e4;
  padding-top: 16px;
  font-weight: 700;
  color: var(--green);
}
.solution {
  aspect-ratio: 4/3;
  background: #12382e;
  min-height: 250px;
}
.solution .photo,
.solution .photo:after {
  position: absolute;
  inset: 0;
  aspect-ratio: auto;
}
.solution .photo:after {
  content: '';
  background: linear-gradient(0deg, #041610f5, transparent 82%);
}
.solution .caption {
  position: relative;
  pointer-events: none;
  justify-content: end;
  padding: clamp(22px, 2vw, 36px);
  gap: 10px;
  color: white;
}
.solution h3 {
  color: white;
  font-size: clamp(24px, 2vw, 30px);
}
.solution a {
  pointer-events: auto;
}
.solution .tags a {
  color: white;
}
article:focus-within {
  outline: 3px solid var(--green);
  outline-offset: 3px;
}
@media (hover: hover) and (prefers-reduced-motion: no-preference) {
  article:hover img {
    transform: scale(1.05);
  }
  article:hover h3 svg {
    transform: translateX(4px);
  }
  .case:hover h3 {
    color: var(--green);
  }
}
@media (max-width: 1199px) {
  .stories {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
@media (max-width: 767px) {
  .stories {
    grid-template-columns: minmax(0, 1fr);
  }
  .caption {
    padding: 18px;
  }
}
.mosaic {
  gap: clamp(14px, 1.2vw, 22px);
  grid-auto-rows: minmax(clamp(230px, 14vw, 276px), auto);
}
.mosaic .solution {
  aspect-ratio: auto;
  min-height: 0;
  border-radius: 0;
  background: #303e44;
  color: white;
}
.mosaic .green { background: var(--color-primary-600); }
.mosaic .light { background: #e7eae9; color: #293b40; }
.mosaic .photo { background: transparent; }
.mosaic .photo:after { background: none; }
.mosaic .scene .photo:after {
  background: linear-gradient(180deg, #10232eef, #10232e9c 40%, #10232e14 85%);
}
.mosaic .caption {
  justify-content: start;
  padding: clamp(22px, 1.85vw, 34px);
  gap: 18px;
  color: inherit;
}
.mosaic h3 {
  font-size: clamp(26px, 2.25vw, 42px);
  font-weight: 750;
  color: inherit;
}
.mosaic h3:after {
  content: '';
  display: block;
  width: 38px;
  margin-top: 10px;
  border-bottom: 2px solid;
  transition: width .25s;
}
.mosaic article:is(:hover, :focus-within) h3:after { width: 80px; }
.mosaic .tags a {
  color: inherit;
  border: 1px solid;
  padding: 6px 12px;
  font-size: clamp(15px, 1vw, 18px);
  line-height: 1.5;
  text-decoration: none;
}
.mosaic .tags a + a:before { content: none; }
.mosaic .tags a:is(:hover, :focus-visible) { background: white; color: var(--green); }
.mosaic .light .tags a:is(:hover, :focus-visible) { background: var(--green); color: white; }
@media (min-width: 1200px) {
  .mosaic { grid-auto-flow: dense; }
  .mosaic .tall { grid-row: span 2; }
  .mosaic .wide { grid-column: span 2; }
  .mosaic article:only-child { grid-column: 1 / -1; }
}
@media (max-width: 767px) {
  .mosaic { grid-auto-rows: auto; }
  .mosaic .scene { min-height: 310px; }
  .mosaic .caption { padding: 24px 20px 32px; }
}
</style>