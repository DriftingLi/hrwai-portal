<template>
  <div class="featured-carousel">
    <div
      ref="track"
      class="featured-track"
      @scroll.passive="syncPosition"
      @pointermove="onPointerMove"
      @pointerdown="dragging = true"
      @pointerup="dragging = false"
      @pointercancel="dragging = false"
      @pointerleave="onPointerLeave"
      @focusin="focused = true"
      @focusout="onFocusOut"
    >
      <article
        v-for="(item, index) in items"
        :key="item.content_id"
        class="featured-slide"
        :inert="index !== active"
      >
        <a :href="featuredArticlePath(item)" class="slide-link">
          <div class="slide-media" aria-hidden="true">
            <img v-if="item.cover_image" :src="resolveFileUrl(item.cover_image)" alt="" loading="lazy" decoding="async" draggable="false" />
          </div>
          <div class="slide-body">
            <div class="slide-meta">
              <span v-if="featuredArticleCategoryLabel(item)">{{ featuredArticleCategoryLabel(item) }}</span>
              <time v-if="item.published_at" :datetime="item.published_at">{{ formatDate(item.published_at) }}</time>
            </div>
            <h3>{{ item.title }}</h3>
            <p v-if="item.summary">{{ item.summary }}</p>
          </div>
        </a>
      </article>
    </div>

    <div v-if="items.length > 1" class="carousel-controls">
      <span :aria-live="rotating ? 'off' : 'polite'">{{ active + 1 }} / {{ items.length }}</span>
      <button type="button" :aria-label="labels.previous" @click="move(-1)">←</button>
      <button
        v-if="!reducedMotion"
        type="button"
        :aria-label="autoplay ? labels.pause : labels.play"
        @click="autoplay = !autoplay"
      ><span aria-hidden="true">{{ autoplay ? 'Ⅱ' : '▶' }}</span></button>
      <button type="button" :aria-label="labels.next" @click="move(1)">→</button>
    </div>
  </div>
</template>

<script setup lang="ts">
// 首页精选资讯轮播（Vue island，client:visible）：条目来自构建期 props，不请求首页资讯接口。
import { computed, nextTick, onMounted, onUnmounted, ref, watch, watchEffect } from 'vue'
import { featuredArticleCategoryLabel, featuredArticlePath, type FeaturedContent } from '../../content/featured'
import { formatDate } from '../../i18n/format-date'
import type { PortalLocale } from '../../i18n/locale'
import { resolveFileUrl } from '../../media/file-url'

const props = defineProps<{ locale: PortalLocale; items: FeaturedContent[] }>()

const controls = {
  zh: { previous: '上一条资讯', next: '下一条资讯', pause: '暂停轮播', play: '播放轮播' },
  en: { previous: 'Previous story', next: 'Next story', pause: 'Pause slideshow', play: 'Play slideshow' },
  ru: { previous: 'Предыдущая новость', next: 'Следующая новость', pause: 'Приостановить показ', play: 'Возобновить показ' }
} as const
const labels = computed(() => controls[props.locale])
const track = ref<HTMLElement | null>(null)
const active = ref(0)
const autoplay = ref(true)
const reducedMotion = ref(false)
const inView = ref(false)
const hovered = ref(false)
const focused = ref(false)
const dragging = ref(false)
const pageVisible = ref(true)
const rotating = computed(() =>
  props.items.length > 1 && autoplay.value && !reducedMotion.value &&
  inView.value && pageVisible.value && !hovered.value && !focused.value && !dragging.value
)

function goTo(index: number) {
  if (!track.value || !props.items.length) return
  active.value = index
  if (typeof track.value.scrollTo === 'function') track.value.scrollTo({ left: track.value.clientWidth * index, behavior: 'auto' })
  else track.value.scrollLeft = track.value.clientWidth * index
}

function move(step: number) {
  const count = props.items.length
  if (count > 1) goTo((active.value + step + count) % count)
}

function syncPosition() {
  const element = track.value
  if (!element?.clientWidth || !props.items.length) return
  active.value = Math.min(props.items.length - 1, Math.max(0, Math.round(element.scrollLeft / element.clientWidth)))
}

function onPointerMove(event: PointerEvent) {
  if (event.pointerType === 'mouse' && (event.movementX || event.movementY)) hovered.value = true
}

function onPointerLeave() {
  hovered.value = false
  dragging.value = false
}

function onFocusOut(event: FocusEvent) {
  const next = event.relatedTarget
  if (!(next instanceof Node) || !(event.currentTarget as HTMLElement).contains(next)) focused.value = false
}

watch(() => props.items, () => nextTick(() => goTo(0)))
watchEffect((onCleanup) => {
  if (!rotating.value) return
  const timer = setInterval(() => move(1), 5500)
  onCleanup(() => clearInterval(timer))
})

onMounted(() => {
  const motion = typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-reduced-motion: reduce)') : undefined
  const updateMotion = () => { reducedMotion.value = motion ? motion.matches : false }
  const updateVisibility = () => { pageVisible.value = !document.hidden }
  const onResize = () => goTo(active.value)
  updateMotion()
  updateVisibility()
  motion?.addEventListener?.('change', updateMotion)
  document.addEventListener('visibilitychange', updateVisibility)
  window.addEventListener('resize', onResize)
  const observer = typeof IntersectionObserver === 'undefined'
    ? undefined
    : new IntersectionObserver(([entry]) => { inView.value = Boolean(entry?.isIntersecting) }, { threshold: 0.5 })
  if (track.value && observer) observer.observe(track.value)
  else inView.value = true
  onUnmounted(() => {
    observer?.disconnect()
    motion?.removeEventListener?.('change', updateMotion)
    document.removeEventListener('visibilitychange', updateVisibility)
    window.removeEventListener('resize', onResize)
  })
})
</script>

<style scoped>
.featured-carousel {
  border-radius: var(--radius-lg);
  overflow: hidden;
  background: var(--color-bg-card);
}
.featured-track {
  display: flex;
  overflow-x: auto;
  scroll-snap-type: x mandatory;
  overscroll-behavior-inline: contain;
  scrollbar-width: none;
}
.featured-track::-webkit-scrollbar { display: none; }
.featured-slide {
  flex: 0 0 100%;
  min-width: 0;
  scroll-snap-align: start;
}
.slide-link {
  display: grid;
  grid-template-columns: 49% minmax(0, 1fr);
  height: 100%;
  text-decoration: none;
}
.slide-link:focus-visible { outline-offset: -2px; }
.slide-media {
  position: relative;
  width: 100%;
  aspect-ratio: 16/10;
  overflow: hidden;
  align-self: center;
}
.slide-media:empty {
  background: var(--surface-hero-ink) url("/images/hero-b-800.webp") center / cover;
}
.slide-media img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform var(--duration-slow);
}
.slide-body {
  align-self: center;
  padding: clamp(20px, 3vw, 54px);
  overflow-wrap: anywhere;
}
.slide-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 2px 10px;
  font-size: var(--text-sm);
  color: var(--color-text-secondary);
  margin-bottom: 14px;
}
.slide-meta span {
  color: var(--color-primary-700);
  font-weight: 600;
}
.slide-body h3,
.slide-body p {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
}
.slide-body h3 { font-size: clamp(22px, 2.3vw, 34px); }
.slide-link:hover h3 { color: var(--color-primary-700); }
.slide-body p {
  margin-top: 16px;
  font-size: 16px;
  color: var(--color-text-secondary);
}
.carousel-controls {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  padding: 12px;
  border-top: 1px solid var(--color-border-light);
}
.carousel-controls > span {
  margin-inline-end: 6px;
  color: var(--color-text-secondary);
  font-size: 13px;
}
.carousel-controls button {
  min-width: 44px;
  min-height: 44px;
  color: var(--color-text-primary);
  background: var(--color-bg-card);
  border: 1px solid var(--color-border);
  font: inherit;
  cursor: pointer;
  border-radius: var(--radius-button);
  transition: background-color var(--duration-hover);
}
.carousel-controls button:hover {
  background: var(--color-primary-600);
  color: white;
}
.slide-link:hover img { transform: scale(1.04); }
@media (max-width: 760px) {
  .slide-link { grid-template-columns: minmax(0, 1fr); }
  .slide-body p { display: none; }
}
</style>