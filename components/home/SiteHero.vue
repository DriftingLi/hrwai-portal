<template>
  <section id="hero" class="site-hero" aria-labelledby="hero-title">
    <div class="portal-shell hero-inner">
      <div class="hero-copy">
        <h1 id="hero-title">{{ copy.title }}</h1>
        <p>{{ copy.description }}</p>
        <a class="hero-action" href="#products">
          {{ copy.action }}
          <span aria-hidden="true">↓</span>
        </a>
      </div>

      <figure class="hero-equipment">
        <div class="hero-image">
          <img
            :src="equipmentImage(heroEquipmentId)"
            :alt="'NTE240 ' + copy.caption"
            width="593"
            height="446"
            fetchpriority="high"
          />
        </div>
        <figcaption>
          <strong>NTE240</strong>
          <span>{{ copy.caption }}</span>
        </figcaption>
      </figure>
    </div>
  </section>
</template>

<script setup lang="ts">
import { equipmentImage, heroEquipmentId } from '~/config/equipment'
import { usePortalLocale } from '~/composables/usePortalLocale'

const { locale } = usePortalLocale()
const heroCopy = {
  zh: { title: '矿山与工程设备', description: '按工序浏览设备，覆盖钻孔、采装、运输与选矿。', action: '浏览设备', caption: '电传动矿用自卸车' },
  en: {
    title: 'Mining & Construction Equipment',
    description: 'Browse equipment by application, from drilling and haulage to mineral processing.',
    action: 'Browse equipment',
    caption: 'Electric drive mining truck'
  },
  ru: {
    title: 'Горная и строительная техника',
    description: 'Подберите технику по назначению: от бурения и перевозки до обогащения полезных ископаемых.',
    action: 'Смотреть каталог',
    caption: 'Карьерный самосвал с электроприводом'
  }
}
const copy = computed(() => heroCopy[locale.value])
</script>

<style scoped>
.site-hero {
  border-bottom: 1px solid var(--color-border);
}

.hero-inner {
  display: grid;
  grid-template-columns: minmax(0, 0.92fr) minmax(0, 1fr);
  align-items: center;
  gap: clamp(24px, 5.4vw, 86px);
  padding-top: clamp(48px, 7vw, 118px);
  padding-bottom: clamp(48px, 7vw, 118px);
}

.hero-copy::before {
  content: '';
  display: block;
  width: 44px;
  height: 3px;
  background: var(--color-primary-600);
  margin-bottom: 23px;
}

.hero-copy h1 {
  font-family: 'Space Grotesk', var(--font-display);
  font-size: clamp(38px, 5.3vw, 82px);
  font-weight: 700;
  line-height: 1.06;
  letter-spacing: -0.055em;
  max-width: 12ch;
}

.hero-copy h1:lang(zh-CN) {
  font-family: 'MiSans', var(--font-display);
  max-width: 9em;
  letter-spacing: -0.041em;
}

.hero-copy h1:lang(ru) {
  font-family: var(--font-display);
  max-width: 14ch;
  overflow-wrap: anywhere;
}

.hero-copy p {
  color: var(--color-text-secondary);
  font-size: clamp(15px, 1.25vw, 19px);
  line-height: 1.75;
  max-width: 40ch;
  margin-top: 21px;
}

.hero-action {
  display: inline-flex;
  align-items: center;
  justify-content: space-between;
  gap: 26px;
  min-height: 49px;
  padding: 0 18px;
  margin-top: 29px;
  background: var(--color-text-primary);
  color: white;
  font-size: 14px;
  font-weight: 700;
}

.hero-action:hover {
  background: var(--color-primary-700);
}

.hero-action span {
  font-size: 18px;
}

.hero-equipment {
  background: white;
  border: 1px solid var(--color-border);
}

.hero-image {
  aspect-ratio: 1.48;
  display: grid;
  place-items: center;
  overflow: hidden;
}

.hero-image img {
  width: 100%;
  height: 100%;
  min-height: 0;
  object-fit: contain;
}

.hero-equipment figcaption {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 4px 13px;
  padding: 13px 18px;
  border-top: 1px solid var(--color-border);
  color: var(--color-text-secondary);
  font-size: 13px;
}

.hero-equipment strong {
  color: var(--color-primary-700);
  font-family: var(--font-mono);
  font-size: 14px;
}

@media (max-width: 720px) {
  .hero-inner {
    grid-template-columns: minmax(0, 1fr);
    gap: 31px;
    padding-top: 32px;
    padding-bottom: 32px;
  }

  .hero-copy h1 {
    font-size: clamp(37px, 8.8vw, 60px);
  }

  .hero-copy::before {
    margin-bottom: 16px;
  }

  .hero-copy p {
    margin-top: 15px;
  }

  .hero-action {
    margin-top: 20px;
  }
}
</style>
