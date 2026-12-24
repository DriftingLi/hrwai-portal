<template>
  <div v-if="id" class="album">
    <div
      v-if="grid && images.length === photos.length && photos.length > 1"
      class="pictures"
      :class="{ pair: photos.length === 2 }"
    >
      <button v-for="(src, i) in photos" :key="src" @click="viewer?.open(images, i)">
        <StoryPhoto
          :src="media(src, 'detail.jpg')"
          :retry="labels.retry"
          :label="infoTitle"
          loading="lazy"
        />
      </button>
    </div>
    <template v-else>
      <video
        muted
        v-if="playing"
        :key="id"
        :src="media(id, 'play.mp4')"
        controls
        playsinline
        autoplay
        :poster="media(id)"
        @error="playing = false"
      />
      <button
        v-else
        class="main"
        :style="{ '--poster': 'url(' + media(id) + ')' }"
        @click="
          story.media[id]?.video
            ? (playing = true)
            : viewer?.open(images, images.indexOf(media(id, 'hd.jpg')))
        "
      >
        <StoryPhoto
          :src="media(id, 'detail.jpg')"
          loading="lazy"
          :label="infoTitle"
          :retry="labels.retry"
        />
        <span v-if="story.media[id]?.video"><StoryIcon name="play" /></span>
      </button>
      <div v-if="photos.length > 1" class="strip">
        <button v-for="(photo, i) in photos" :key="i" :aria-pressed="active === i" @click="active = i">
          <img :src="media(photo)" loading="lazy" :alt="String(i + 1)" /><small
            v-if="story.media[photo]?.video"
            ><StoryIcon name="play"
          /></small>
        </button>
      </div>
    </template>
    <ProductImageViewer ref="viewer" :locale="locale" />
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import ProductImageViewer from '../product/ProductImageViewer.vue'
import StoryIcon from './StoryIcon.vue'
import StoryPhoto from './StoryPhoto.vue'
import { storyInfo, storyLabels, storyMediaUrl, type Story } from '../../content/showcase'
import type { PortalLocale } from '../../i18n/locale'
import type { MediaBases } from '../../media/resolve-media'

const props = defineProps<{ story: Story; ids: string[]; grid?: boolean; locale: PortalLocale; bases: MediaBases }>()
const labels = computed(() => storyLabels(props.locale))
const infoTitle = computed(() => storyInfo(props.story, props.locale).title)
const media = (id: string, file = 'thumb.jpg') => storyMediaUrl(id, file, props.bases)
const photos = computed(() => props.ids.map(id => storyInfo(props.story, props.locale).media(id)))
const active = ref(0)
const id = computed(() => photos.value[active.value] || photos.value[0] || '')
const images = computed(() =>
  photos.value.filter(k => !props.story.media[k]?.video).map(k => media(k, 'hd.jpg')),
)
const viewer = ref<InstanceType<typeof ProductImageViewer> | null>(null)
const playing = ref(false)
watch(id, () => (playing.value = false))
watch(
  () => props.ids.join(','),
  () => {
    active.value = 0
    playing.value = false
  },
)
</script>

<style scoped>
.album {
  min-width: 0;
}
video,
.main {
  display: block;
  width: 100%;
  background: #101815;
  aspect-ratio: 16/9;
  border-radius: 5px;
  overflow: hidden;
}
button {
  position: relative;
  padding: 0;
  border: 0;
  cursor: pointer;
}
img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: contain;
}
.strip {
  display: flex;
  gap: 10px;
  margin-top: 12px;
  overflow: auto;
}
.strip button {
  flex: 0 0 100px;
  aspect-ratio: 16/9;
  border: 2px solid transparent;
  border-radius: 6px;
  overflow: hidden;
}
.strip img {
  object-fit: cover;
}
.strip [aria-pressed='true'] {
  border-color: var(--color-primary-600);
}
span,
small {
  position: absolute;
  inset: 0;
  margin: auto;
  display: grid;
  place-items: center;
  color: white;
  background: #102b248c;
  border: 1px solid #fffc;
  border-radius: 50%;
  width: 3em;
  height: 3em;
  font-size: 22px;
}
small {
  font-size: 10px;
}

.main:has(.retry-photo) span {display:none}
.main:before {
  content: '';
  position: absolute;
  inset: -20px;
  background: var(--poster) center/cover;
  filter: blur(22px);
  opacity: 0.5;
}
.main img {
  position: relative;
}
.pictures {
  display: grid;
  gap: 16px;
  grid-template-columns: repeat(3, minmax(0, 1fr));
}
.pictures.pair {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}
.pictures button {
  aspect-ratio: 4/3;
  overflow: hidden;
  border-radius: 5px;
  cursor: zoom-in;
}
.pictures img {
  object-fit: cover;
}
@media (max-width: 600px) {
  .pictures,
  .pictures.pair {
    grid-template-columns: 1fr;
  }
}
</style>