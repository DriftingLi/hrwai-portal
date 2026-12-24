<template>
  <section id="hero" class="site-hero" aria-labelledby="hero-title">
    <HeroSlider v-model:active="active" :slides="slides" :alts="alts" :locale="locale" />
    <div class="hero-scrim" aria-hidden="true"></div>

    <div class="portal-shell hero-inner">
      <div class="hero-copy">
        <p class="portal-eyebrow portal-eyebrow--on-dark hero-in hero-in--1">{{ copy.eyebrow }}</p>
        <h1 :key="active" id="hero-title" class="hero-in hero-in--2">{{ title }}</h1>
        <p :key="'description-' + active" class="hero-description hero-in hero-in--3">{{ description }}</p>
        <div class="hero-actions hero-in hero-in--4">
          <a class="portal-btn" :href="primaryHref">
            <span>{{ isRoads ? copy.roads : copy.action }}</span>
            <span class="portal-btn__arrow" aria-hidden="true">→</span>
          </a>
          <a class="portal-btn portal-btn--on-dark" href="#inquiry">
            <span>{{ copy.secondary }}</span>
            <span class="portal-btn__arrow" aria-hidden="true">→</span>
          </a>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { storyURL } from '../../content/showcase'
import { productCatalogPaths, type PortalLocale } from '../../i18n/locale'
import { portalHeroSlides } from '../../site/hero'
import HeroSlider from './HeroSlider.vue'

const props = defineProps<{ locale: PortalLocale }>()
const slides = portalHeroSlides
const active = ref(0)
const heroCopy = {
  zh: {
    eyebrow: '和润天下 · HRWAI-TECH',
    roads: '查看道路建设方案', action: '浏览产品', secondary: '联系我们',
  },
  en: {
    eyebrow: 'HRWAI-TECH',
    roads: 'Explore road construction', action: 'Browse products', secondary: 'Contact HRWAI',
  },
  ru: {
    eyebrow: 'HRWAI-TECH',
    roads: 'Решения для дорог', action: 'Смотреть каталог', secondary: 'Связаться с нами',
  }
} as const
const copy = computed(() => heroCopy[props.locale])
const isRoads = computed(() => slides[active.value]?.key === 'roads')
const current = computed(() => (slides[active.value] ?? slides[0])[props.locale])
const title = computed(() => current.value[0])
const description = computed(() => current.value[1])
const alts = computed(() => slides.map(slide => slide[props.locale][2]))
const primaryHref = computed(() => isRoads.value
  ? storyURL(props.locale, 'solution', 'roads')
  : productCatalogPaths[props.locale])
</script>

<style scoped>
/* 样式沿用旧 SiteHero（DESIGN.md §3）：左深右浅遮罩、首帧文案可见、字族按语言切换。 */
.site-hero {
  position: relative;
  display: flex;
  align-items: center;
  min-height: clamp(580px, calc(100svh - var(--header-height)), 860px);
  background: var(--surface-hero-ink);
  color: #fff;
  overflow: hidden;
  isolation: isolate;
}
.hero-scrim {
  position: absolute;
  inset: 0;
  z-index: 1;
  background: var(--hero-overlay);
  pointer-events: none;
}
.hero-inner {
  position: relative;
  z-index: 2;
  padding-block: clamp(40px, 8vw, 120px);
  pointer-events: none;
}
.hero-actions .portal-btn { pointer-events: auto; }
.hero-copy { max-width: min(100%, 720px); }
.hero-copy h1 {
  margin-top: clamp(12px, 1.6vw, 20px);
  color: #fff;
  font-family: 'Space Grotesk', var(--font-display);
  font-size: var(--text-hero);
  font-weight: 700;
  line-height: 1.12;
  letter-spacing: -0.045em;
  max-width: 100%;
  overflow-wrap: anywhere;
}
.hero-copy h1:lang(zh-CN) {
  font-family: 'MiSans', var(--font-display);
  max-width: 9em;
  letter-spacing: -0.041em;
}
.hero-copy h1:lang(en) { text-wrap: balance; }
.hero-copy h1:lang(ru) {
  font-family: var(--font-display);
  max-width: 100%;
}
.hero-description:lang(zh-CN) { max-width: 26em; text-wrap: balance; }
.hero-description {
  min-height: 2lh;
  margin-top: clamp(12px, 1.6vw, 20px);
  color: #fff;
  font-size: var(--text-intro);
  line-height: 1.55;
  max-width: 600px;
  text-wrap: pretty;
}
.hero-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 20px;
  margin-top: clamp(20px, 2.6vw, 32px);
}
/* 入场：只做位移，不做 opacity 起步（首帧即有文案）。 */
.hero-in { animation: heroRise var(--duration-hero-rise) var(--ease-out-expo) both; }
.hero-in--1 { animation-delay: 60ms; }
.hero-in--2 { animation-delay: 120ms; }
.hero-in--3 { animation-delay: 180ms; }
.hero-in--4 { animation-delay: 240ms; }
@keyframes heroRise {
  from { transform: translateY(18px); }
  to { transform: translateY(0); }
}
.hero-copy .portal-eyebrow {
  border: 1px solid #ffffff70;
  background: #10171359;
  border-radius: var(--radius-full);
  padding: 9px 16px;
  font-size: var(--text-base);
  font-weight: 500;
  letter-spacing: .04em;
}
.hero-copy .portal-eyebrow::before { display: none; }
.hero-actions .portal-btn {
  min-height: 64px;
  padding-inline: 36px;
  font-size: var(--text-lg);
  gap: 22px;
}
.hero-actions .portal-btn__arrow { font-size: 1.35em; }
.site-hero :focus-visible { outline-color: white; }
@media (max-width: 900px) {
  .site-hero { min-height: clamp(540px, 64svh, 670px); }
  .hero-inner { padding-block: 68px 104px; }
  .hero-copy { max-width: 560px; }
  .hero-actions .portal-btn { min-height: 54px; padding-inline: 22px; gap: 12px; font-size: var(--text-base); }
}
@media (max-width: 600px) {
  .hero-description:not(:lang(zh-CN)) { min-height: 3lh; }
  .site-hero { min-height: clamp(520px, 66svh, 580px); }
  .hero-inner { padding-block: 44px 90px; }
  .hero-copy .portal-eyebrow { font-size: 12px; padding: 7px 12px; }
  .hero-actions { flex-direction: column; align-items: flex-start; gap: 12px; margin-top: 24px; }
  .hero-actions .portal-btn { min-height: 50px; min-width: 178px; justify-content: space-between; }
}
</style>