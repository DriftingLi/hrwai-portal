<script setup lang="ts">
import { storyMedia, storyInfo, storyLabels, type Story } from '~/utils/showcase'
const props = defineProps<{ story: Story; ids: string[]; grid?: boolean }>()
const { locale } = usePortalLocale()
const photos = computed(() => props.ids.map(storyInfo(props.story, locale.value).media))
const active = ref(0)
const id = computed(() => photos.value[active.value] || photos.value[0] || '')
const images = computed(() =>
  photos.value.filter((k) => !props.story.media[k]?.video).map((k) => storyMedia(k, 'hd.jpg')),
)
const viewer = ref<{ open: (list: string[], index: number) => void }>()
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
<template>
  <div v-if="id" class="album">
    <div
      v-if="grid && images.length === photos.length && photos.length > 1"
      class="pictures"
      :class="{ pair: photos.length === 2 }"
    >
      <button v-for="(src, i) in photos" :key="src" @click="viewer?.open(images, i)">
        <StoryPhoto
          :src="storyMedia(src, 'detail.jpg')"
          :retry="storyLabels(locale).retry"
          :label="storyInfo(story, locale).title"
          loading="lazy"
        />
      </button>
    </div>
    <template v-else>
      <video
        muted
        v-if="playing"
        :key="id"
        :src="storyMedia(id, 'play.mp4')"
        controls
        playsinline
        autoplay
        :poster="storyMedia(id)"
        @error="playing = false"
      />
      <button
        v-else
        class="main"
        :style="{ '--poster': 'url(' + storyMedia(id) + ')' }"
        @click="
          story.media[id]?.video
            ? (playing = true)
            : viewer?.open(images, images.indexOf(storyMedia(id, 'hd.jpg')))
        "
      >
        <StoryPhoto
          :src="storyMedia(id, 'detail.jpg')"
          loading="lazy"
          :label="storyInfo(story, locale).title"
          :retry="storyLabels(locale).retry"
        />
        <span v-if="story.media[id]?.video"><StoryIcon name="play" /></span>
      </button>
      <div v-if="photos.length > 1" class="strip">
        <button v-for="(photo, i) in photos" :key="i" :aria-pressed="active === i" @click="active = i">
          <img :src="storyMedia(photo)" loading="lazy" :alt="String(i + 1)" /><small
            v-if="story.media[photo]?.video"
            ><StoryIcon name="play"
          /></small>
        </button>
      </div> </template
    ><ProductImageViewer ref="viewer" :locale="locale" />
  </div>
</template>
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
