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
      <picture v-for="(slide, index) in slides" :key="slide.key">
        <source v-if="slide.src === portalHeroPreload.src" type="image/avif" :srcset="heroAvif.srcset" :sizes="slide.sizes" />
        <img
          class="hero-slider__frame"
          :class="{ 'is-active': index === active }"
          :src="requested.has(index) ? slide.src : undefined"
          :style="{ objectPosition: slide.position }"
          :srcset="requested.has(index) ? slide.srcset : undefined"
          :sizes="slide.sizes"
          :alt="alts[index]"
          :inert="index === active ? undefined : true"
          :fetchpriority="index === active ? 'high' : 'low'"
          :loading="index === 0 ? 'eager' : 'lazy'"
          decoding="async"
          width="1672"
          height="941"
          draggable="false"
        />
      </picture>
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
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive, ref, watch, watchEffect } from 'vue'
import type { PortalLocale } from '../../i18n/locale'
import { heroAvif, portalHeroPreload, type PortalHeroSlide } from '../../site/hero'

const props = defineProps<{ slides: readonly PortalHeroSlide[]; alts: string[]; locale: PortalLocale }>()

const controlCopy = {
  zh: {
    carousel: '轮播', label: '设备作业场景',
    previous: '上一张背景图', next: '下一张背景图', goTo: (index: number) => '切换到第 ' + (index + 1) + ' 张背景图'
  },
  en: {
    carousel: 'carousel', label: 'Equipment at work',
    previous: 'Previous background image', next: 'Next background image', goTo: (index: number) => 'Show background image ' + (index + 1)
  },
  ru: {
    carousel: 'карусель', label: 'Техника в работе',
    previous: 'Предыдущее фоновое изображение', next: 'Следующее фоновое изображение', goTo: (index: number) => 'Показать фоновое изображение ' + (index + 1)
  }
} as const
const labels = computed(() => controlCopy[props.locale])

const active = defineModel<number>('active', { default: 0 })
const requested = reactive(new Set([active.value]))
watch(active, index => requested.add(index), { flush: 'sync' })
const reducedMotion = ref(false)
const pageVisible = ref(false)

const rotating = computed(() =>
  props.slides.length > 1 && !reducedMotion.value && pageVisible.value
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
  // 首图独占首屏带宽，自动切换前再请求下一张。
  const preload = setTimeout(() => requested.add(next % props.slides.length), 3500)
  const timer = setTimeout(() => goTo(next), 5500)
  onCleanup(() => { clearTimeout(preload); clearTimeout(timer) })
})

onMounted(() => {
  const motion = typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-reduced-motion: reduce)') : undefined
  const updateMotion = () => { reducedMotion.value = motion ? motion.matches : false }
  const updateVisibility = () => { pageVisible.value = !document.hidden }
  updateMotion()
  updateVisibility()
  motion?.addEventListener?.('change', updateMotion)
  document.addEventListener('visibilitychange', updateVisibility)
  onUnmounted(() => {
    motion?.removeEventListener?.('change', updateMotion)
    document.removeEventListener('visibilitychange', updateVisibility)
  })
})
</script>

<style scoped>
/* 样式沿用旧 HeroSlider（DESIGN.md §3/§5）：交叉淡入、触屏滑动、reduced-motion 静止。 */
.hero-slider {
  position: absolute;
  inset: 0;
  overflow: hidden;
  touch-action: pan-y pinch-zoom;
  background: var(--surface-hero-ink);
}
.hero-slider__frames { position: absolute; inset: 0; }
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
.hero-slider__frame.is-active { opacity: 1; }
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
@media (max-width: 900px) {
  .hero-slider__controls { bottom: 22px; }
  .hero-slider__arrow { min-height: 44px; min-width: 44px; }
}
@media (max-width: 600px) {
  .hero-slider__controls { bottom: 14px; right: 50%; transform: translateX(50%); gap: 4px; }
  .hero-slider__arrow { display: none; }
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