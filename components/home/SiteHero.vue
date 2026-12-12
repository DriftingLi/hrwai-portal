<template>
  <section id="hero" class="site-hero" aria-labelledby="hero-title">
    <HeroSlider :slides="portalHeroSlides" :alts="alts" />
    <div class="hero-scrim" aria-hidden="true"></div>

    <div class="portal-shell hero-inner">
      <div class="hero-copy">
        <p class="portal-eyebrow portal-eyebrow--on-dark hero-in hero-in--1">{{ copy.eyebrow }}</p>
        <h1 id="hero-title" class="hero-in hero-in--2">{{ title }}</h1>
        <p class="hero-description hero-in hero-in--3">{{ copy.description }}</p>
        <div class="hero-actions hero-in hero-in--4">
          <NuxtLink class="portal-btn" :to="catalogPath">
            <span>{{ copy.action }}</span>
            <span class="portal-btn__arrow" aria-hidden="true">→</span>
          </NuxtLink>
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
import heroTitles from '~/config/hero-titles.json'
import { portalHeroSlides } from '~/config/portalHero'
import { usePortalLocale } from '~/composables/usePortalLocale'

const { catalogPath, locale } = usePortalLocale()
const heroCopy = {
  zh: {
    eyebrow: '和润天下 · HRWAI-TECH',
    description: '从矿用自卸车到破碎筛分设备，按工况查找设备、查看型号，或直接联系我们。',
    action: '浏览设备', secondary: '联系我们',
    images: ['露天矿区的挖掘机正在给矿用自卸车装载矿石', '矿用自卸车沿露天矿山的台阶道路行驶']
  },
  en: {
    eyebrow: 'HRWAI-TECH',
    description: 'From haul trucks to crushing and screening plants, explore equipment for your operating conditions or talk to our team.',
    action: 'Browse equipment', secondary: 'Contact HRWAI',
    images: ['An excavator loading a haul truck in an open-pit mine', 'Haul trucks on terraced mine roads at sunrise']
  },
  ru: {
    eyebrow: 'HRWAI-TECH',
    description: 'От карьерных самосвалов до дробильных установок. Подберите модель для ваших условий или свяжитесь с нашей командой.',
    action: 'Смотреть каталог', secondary: 'Связаться с нами',
    images: ['Экскаватор загружает карьерный самосвал', 'Самосвалы на дорогах карьера на рассвете']
  }
}
const copy = computed(() => heroCopy[locale.value])
const alts = computed(() => copy.value.images)
const title = computed(() => heroTitles[locale.value])
</script>

<style scoped>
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

/* 可读性遮罩：左深右浅，白字对比度 ≥ 4.5:1（见 DESIGN.md §3） */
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
}

.hero-inner { pointer-events: none; }
.hero-actions .portal-btn { pointer-events: auto; }
.hero-copy {
  max-width: min(100%, 720px);
}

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

/* 入场：只做位移，不做 opacity 起步（ADR-0003 第 5 条，首帧即有文案） */
.hero-in {
  animation: heroRise var(--duration-hero-rise) var(--ease-out-expo) both;
}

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
  .site-hero { min-height: clamp(520px, 66svh, 580px); }
  .hero-inner { padding-block: 44px 90px; }
  .hero-copy .portal-eyebrow { font-size: 12px; padding: 7px 12px; }
  .hero-actions { flex-direction: column; align-items: flex-start; gap: 12px; margin-top: 24px; }
  .hero-actions .portal-btn { min-height: 50px; min-width: 178px; justify-content: space-between; }
}
</style>
