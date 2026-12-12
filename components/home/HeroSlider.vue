<template>
  <div
    class="hero-slider"
    role="group"
    :aria-roledescription="labels.carousel"
    :aria-label="labels.label"
    @touchstart.passive="startSwipe"
    @touchend.passive="endSwipe"
  >
    <div class="hero-slider__frames">
      <img
        v-for="(slide, index) in slides"
        :key="slide.key"
        class="hero-slider__frame"
        :class="{ 'is-active': index === active }"
        :src="slide.src"
        :srcset="slide.srcset"
        :sizes="slide.sizes"
        :alt="alts[index]"
        :inert="index === active ? undefined : true"
        :fetchpriority="index === 0 ? 'high' : undefined"
        :loading="index === 0 ? 'eager' : 'lazy'"
        decoding="async"
        width="1672"
        height="941"
        draggable="false"
      />
    </div>

    <div v-if="slides.length > 1" class="hero-slider__controls">
      <button type="button" class="hero-slider__arrow" :aria-label="labels.previous" @click="move(-1)">
        <span aria-hidden="true">←</span>
      </button>
      <ol class="hero-slider__dots">
        <li v-for="(slide, index) in slides" :key="slide.key">
          <button
            type="button"
            class="hero-slider__dot"
            :class="{ 'is-active': index === active }"
            :aria-label="labels.goTo(index)"
            :aria-current="index === active ? 'true' : undefined"
            @click="goTo(index)"
          />
        </li>
      </ol>
      <button type="button" class="hero-slider__arrow" :aria-label="labels.next" @click="move(1)">
        <span aria-hidden="true">→</span>
      </button>
      <button v-if="!reducedMotion" type="button" class="hero-slider__arrow play-control" :aria-label="paused ? labels.play : labels.pause" @click="paused = !paused">
        <span aria-hidden="true">{{ paused ? '▶' : 'Ⅱ' }}</span>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { PortalHeroSlide } from '~/config/portalHero'
import { usePortalLocale } from '~/composables/usePortalLocale'

const props = defineProps<{ slides: readonly PortalHeroSlide[], alts: string[] }>()
const { locale } = usePortalLocale()

const controlCopy = {
  zh: {
    pause: '暂停轮播', play: '继续轮播', carousel: '轮播', label: '矿山与工程设备作业场景',
    previous: '上一张背景图', next: '下一张背景图', goTo: (index: number) => '切换到第 ' + (index + 1) + ' 张背景图'
  },
  en: {
    pause: 'Pause slideshow', play: 'Resume slideshow', carousel: 'carousel', label: 'Mining and construction equipment at work',
    previous: 'Previous background image', next: 'Next background image', goTo: (index: number) => 'Show background image ' + (index + 1)
  },
  ru: {
    pause: 'Приостановить показ', play: 'Продолжить показ', carousel: 'карусель', label: 'Горная и строительная техника в работе',
    previous: 'Предыдущее фоновое изображение', next: 'Следующее фоновое изображение', goTo: (index: number) => 'Показать фоновое изображение ' + (index + 1)
  }
}
const labels = computed(() => controlCopy[locale.value])

const paused = ref(false)
const active = ref(0)
const reducedMotion = ref(false)
const pageVisible = ref(false)

const rotating = computed(() =>
  props.slides.length > 1 && !paused.value && !reducedMotion.value && pageVisible.value
)

function goTo(index: number) {
  active.value = (index + props.slides.length) % props.slides.length
}

function move(step: number) {
  goTo(active.value + step)
}

let swipe: Touch | undefined
function startSwipe(event: TouchEvent) {
  swipe = event.touches.length === 1 ? event.touches[0] : undefined
}
function endSwipe(event: TouchEvent) {
  const end = event.changedTouches[0]
  if (!swipe || !end) return
  const dx = end.clientX - swipe.clientX
  if (Math.abs(dx) > Math.max(45, Math.abs(end.clientY - swipe.clientY))) move(dx < 0 ? 1 : -1)
  swipe = undefined
}

watchEffect((onCleanup) => {
  if (!rotating.value) return
  const next = active.value + 1
  const timer = setTimeout(() => goTo(next), 5500)
  onCleanup(() => clearTimeout(timer))
})

onMounted(() => {
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
  const updateMotion = () => { reducedMotion.value = motion.matches }
  const updateVisibility = () => { pageVisible.value = !document.hidden }
  updateMotion()
  updateVisibility()
  motion.addEventListener('change', updateMotion)
  document.addEventListener('visibilitychange', updateVisibility)
  onUnmounted(() => {
    motion.removeEventListener('change', updateMotion)
    document.removeEventListener('visibilitychange', updateVisibility)
  })
})
</script>

<style scoped>
.hero-slider {
  position: absolute;
  inset: 0;
  overflow: hidden;
  touch-action: pan-y pinch-zoom;
  background: var(--surface-hero-ink);
}

.hero-slider__frames {
  position: absolute;
  inset: 0;
}

.hero-slider__frame {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: 60% 50%;
  opacity: 0;
  transition: opacity var(--duration-hero-fade) ease-in-out;
}

.hero-slider__frame:nth-child(2) { object-position: 65% 45%; }
@media (max-width: 760px) {
  .hero-slider__frame { object-position: 58% 50%; }
  .hero-slider__frame:nth-child(2) { object-position: 63% 45%; }
}
.hero-slider__frame.is-active {
  opacity: 1;
}

.hero-slider__controls {
  position: absolute;
  z-index: 3;
  right: var(--home-gutter);
  bottom: clamp(24px, 6vw, 96px);
  display: flex;
  align-items: center;
  gap: 8px;
}

.hero-slider__arrow {
  display: grid;
  place-items: center;
  min-width: 56px;
  min-height: 56px;
  border: 1px solid rgb(255 255 255 / 45%);
  border-radius: var(--radius-sm);
  background: rgb(8 24 18 / 62%);
  color: #fff;
  font: inherit;
  font-size: 22px;
  cursor: pointer;
  transition: background-color var(--duration-hover) ease, border-color var(--duration-hover) ease;
}

.hero-slider__arrow:nth-of-type(2),
.hero-slider__arrow:hover {
  background: var(--color-primary-600);
  border-color: var(--color-primary-600);
}

.hero-slider__arrow:nth-of-type(2):hover { background: var(--btn-fill); }
.hero-slider__controls :focus-visible { outline-color: white; }
.hero-slider__dots { display: none; list-style: none; }
.play-control { font-size: 16px; }
@media (max-width: 900px) {
  .hero-slider__controls { bottom: 22px; }
  .hero-slider__arrow { min-height: 44px; min-width: 44px; }
}
@media (max-width: 600px) {
  .hero-slider__controls { bottom: 14px; right: 50%; transform: translateX(50%); gap: 4px; }
  .hero-slider__arrow:not(.play-control) { display: none; }
  .hero-slider__dots { display: flex; }
  .hero-slider__dot { display: grid; place-items: center; width: 44px; height: 44px; background: none; border: 0; }
  .hero-slider__dot::before {
    content: "";
    border-radius: 50%;
    width: 9px;
    height: 9px;
    background: #ffffff80;
  }
  .hero-slider__dot.is-active::before { background: white; outline: 2px solid white; outline-offset: 4px; }
}
</style>
