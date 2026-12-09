<template>
  <section id="hero" class="site-hero" aria-labelledby="hero-title">
    <div class="portal-shell hero-inner">
      <div class="hero-copy">
        <h1 id="hero-title">{{ title }}</h1>
        <p>{{ copy.description }}</p>
        <NuxtLink class="hero-action" :to="catalogPath">
          {{ copy.action }} <span aria-hidden="true">→</span>
        </NuxtLink>
      </div>

      <figure class="hero-equipment">
        <img
          :src="portalHeroImage"
          :srcset="portalHeroSrcset"
          :sizes="portalHeroSizes"
          :alt="copy.image"
          width="1280"
          height="640"
          fetchpriority="high"
        />
        <figcaption>{{ copy.caption }}</figcaption>
      </figure>
    </div>
  </section>
</template>

<script setup lang="ts">
import { portalHeroImage, portalHeroSizes, portalHeroSrcset } from '~/config/portalHero'
import { usePortalLocale } from '~/composables/usePortalLocale'

const { catalogPath, locale, identity } = usePortalLocale()
const heroCopy = {
  zh: {
    description: '按设备类别查看实拍和型号。', action: '浏览设备',
    image: '多种矿山和工程设备分布在露天矿山的作业台阶上', caption: '露天矿山作业场景示意'
  },
  en: {
    description: 'Browse equipment photos and models by category.',
    action: 'Browse equipment', image: 'Mining and construction machines arranged on benches in an open-pit mine',
    caption: 'Open-pit mine illustration'
  },
  ru: {
    description: 'Фотографии и модели техники по категориям.',
    action: 'Смотреть каталог', image: 'Горная и строительная техника на уступах открытого карьера',
    caption: 'Иллюстрация работ в карьере'
  }
}
const copy = computed(() => heroCopy[locale.value])
// The hero headline is the site name, so it stays in sync with the rest of the portal.
const title = computed(() => identity.value.name)
</script>

<style scoped>
.site-hero {
  border-bottom: 1px solid var(--color-border);
}

.hero-inner {
  display: grid;
  grid-template-columns: minmax(0, 0.8fr) minmax(0, 1.2fr);
  align-items: center;
  gap: clamp(18px, 3.5vw, 52px);
  padding-block: clamp(18px, 3.2vw, 48px);
}

.hero-copy h1 {
  font-family: 'Space Grotesk', var(--font-display);
  font-size: clamp(32px, 4vw, 63px);
  font-weight: 700;
  line-height: 1.08;
  letter-spacing: -0.045em;
  max-width: 14ch;
  overflow-wrap: anywhere;
}

.hero-copy h1:lang(zh-CN) {
  font-family: 'MiSans', var(--font-display);
  max-width: 9em;
  letter-spacing: -0.041em;
}

.hero-copy h1:lang(ru) {
  font-family: var(--font-display);
  max-width: 14ch;
}

.hero-copy p {
  color: var(--color-text-secondary);
  font-size: clamp(14px, 1.25vw, 18px);
  line-height: 1.5;
  max-width: 42ch;
  margin-top: 12px;
}

.hero-action {
  display: inline-flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  min-height: 44px;
  padding: 0 15px;
  margin-top: 16px;
  background: var(--color-text-primary);
  color: white;
  font-size: 14px;
  font-weight: 700;
}

.hero-action:hover {
  background: var(--color-primary-700);
}

.hero-equipment {
  border: 1px solid var(--color-border);
  background: var(--color-bg-card);
  min-width: 0;
}

.hero-equipment img {
  display: block;
  width: 100%;
  height: auto;
}

.hero-equipment figcaption {
  padding: 5px 9px;
  color: var(--color-text-secondary);
  font-size: 11px;
}

@media (max-width: 760px) {
  .hero-inner {
    grid-template-columns: minmax(0, 1fr);
    gap: 13px;
  }

  .hero-copy h1 {
    font-size: clamp(28px, 6.2vw, 45px);
    max-width: 19ch;
  }

  .hero-copy h1:lang(ru) {
    max-width: 19ch;
  }
}
</style>
