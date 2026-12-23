<template>
  <section id="about" class="home-section" aria-labelledby="about-title">
    <div class="portal-shell about-layout">
      <figure>
        <picture>
          <source media="(max-width: 900px)" :srcset="aboutMobileImage.srcset" :sizes="aboutMobileImage.sizes" />
          <img v-bind="aboutImage" width="1600" height="1066" loading="lazy" decoding="async" :alt="copy.building" />
        </picture>
        <figcaption>
          <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
            <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" />
            <circle cx="12" cy="10" r="3" />
          </svg>
          <span>{{ copy.location }}</span>
        </figcaption>
      </figure>
      <div class="about-copy">
        <p class="portal-eyebrow">{{ identity.about }}</p>
        <h2 id="about-title">{{ copy.heading }}</h2>
        <p>{{ copy.intro }}</p>
        <p>{{ copy.research }}</p>
        <ul>
          <li v-for="item in copy.fields" :key="item">
            <svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path d="m3 10 4 4 10-10" />
            </svg>
            {{ item }}
          </li>
        </ul>
        <a class="portal-btn" href="#inquiry">
          {{ identity.contact }} <span class="portal-btn__arrow" aria-hidden="true">→</span>
        </a>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { aboutImage, aboutMobileImage } from '~/config/homeImages'
import { usePortalLocale } from '~/composables/usePortalLocale'

const { locale, identity } = usePortalLocale()
const translations = {
  zh: {
    heading: '工程车辆智能方案与配套产品，一站式供应',
    intro: '和润天下（广州）人工智能科技有限公司（HRWAI），面向工程车辆产业链上下游企业，提供数字化技术方案、配套产品销售与技术服务。',
    research: '依托中新国际联合研究院和华南理工大学的科研团队与实验平台，我们将以下四项技术应用于工程车辆的实际作业场景。',
    fields: ['物联网感知', '产业大数据治理', '人工智能算法', '可信区块链'],
    building: '中新国际联合研究院大楼',
    location: '广州 · 中新国际联合研究院大楼 10 楼'
  },
  en: {
    heading: 'Smart solutions and products for heavy equipment, all in one place',
    intro: 'HRWAI (Guangzhou) Artificial Intelligence Technology Co., Ltd. develops digital solutions, sells complementary products and provides technical services to companies across the heavy equipment supply chain.',
    research: 'Drawing on the research teams and labs of the China-Singapore International Joint Research Institute and South China University of Technology, we develop technologies for field operations in four areas.',
    fields: ['IoT sensing', 'Industrial data governance', 'AI algorithms', 'Trusted blockchain'],
    building: 'China-Singapore International Joint Research Institute',
    location: '10th floor, China-Singapore International Joint Research Institute, Guangzhou'
  },
  ru: {
    heading: 'Умные решения и сопутствующие товары для спецтехники от одного поставщика',
    intro: 'Компания HRWAI (Гуанчжоу) разрабатывает цифровые решения, продаёт сопутствующие товары и оказывает технические услуги предприятиям на всех этапах цепочки поставок спецтехники.',
    research: 'Опираясь на научные коллективы и лаборатории Китайско-сингапурского института совместных исследований и Южно-Китайского технологического университета, мы разрабатываем технологии для реальных условий эксплуатации техники.',
    fields: ['Датчики интернета вещей', 'Управление отраслевыми данными', 'Алгоритмы ИИ', 'Доверенный блокчейн'],
    building: 'Китайско-сингапурский институт совместных исследований',
    location: 'Гуанчжоу, Китайско-сингапурский институт совместных исследований, 10-й этаж'
  }
}
const copy = computed(() => translations[locale.value])
</script>

<style scoped>
#about { border-top: 1px solid var(--color-border-light); }
.about-layout { display: grid; grid-template-columns: 46% 1fr; gap: 7%; }
figure { position: relative; min-height: 440px; }
figure img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: 56% center;
  border-radius: var(--radius-xl);
}
figcaption {
  display: flex;
  align-items: center;
  gap: 12px;
  position: absolute;
  bottom: 32px;
  right: -24px;
  max-width: 85%;
  padding: 18px 22px;
  background: var(--color-primary-600);
  color: white;
  border-radius: var(--radius-button);
}
svg { flex: none; }
h2 { margin: 14px 0 22px; text-wrap: balance; }
.about-copy > p:not(.portal-eyebrow) { margin-top: 12px; color: var(--color-text-secondary); line-height: 1.75; font-size: clamp(16px, 1.25vw, 18px); }
ul { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px 20px; margin: 24px 0 32px; }
li { display: flex; align-items: baseline; gap: 8px; font-weight: 500; }
li svg { align-self: start; margin-top: 2px; color: var(--color-primary-600); }
.portal-btn { min-height: 54px; padding-inline: 26px; }
@media (max-width: 900px) {
  .about-layout { grid-template-columns: minmax(0, 1fr); gap: 32px; }
  figure { min-height: 0; aspect-ratio: 1.6; }
  figcaption { bottom: 12px; right: 12px; max-width: calc(100% - 24px); padding: 10px 12px; font-size: 14px; }
}
@media (max-width: 480px) {
  ul { grid-template-columns: 1fr; gap: 10px; }
  figure { aspect-ratio: 1.28; }
}
</style>
