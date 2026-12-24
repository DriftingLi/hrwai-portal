<template>
  <!--
    首页留资区：#90 的 PortalInquiryForm.vue 合并进集成分支后自动接管 inline 表单；
    在那之前输出静态联系方式面板，保证 #inquiry 锚点与首屏外静态内容完整、且本分支可独立构建。
  -->
  <InquiryForm v-if="InquiryForm" :locale="locale" inline />
  <section v-else id="inquiry" class="portal-inquiry portal-inquiry--inline" aria-labelledby="portal-inquiry-title">
    <div class="portal-shell inquiry-inline">
      <div class="inquiry-aside">
        <p class="portal-eyebrow">{{ copy.eyebrow }}</p>
        <h2 id="portal-inquiry-title">{{ copy.question }}</h2>
        <p>{{ copy.intro }}</p>
        <ul class="inquiry-channels">
          <li>
            <span class="inquiry-channels__label">{{ copy.channelPhone }}</span>
            <a :href="portalPhones[0].href">{{ locale === 'zh' ? portalPhones[0].local : portalPhones[0].international }}</a>
          </li>
          <li>
            <span class="inquiry-channels__label">{{ copy.channelEmail }}</span>
            <a :href="'mailto:' + portalEmail">{{ portalEmail }}</a>
          </li>
          <li>
            <span class="inquiry-channels__label">WhatsApp</span>
            <a :href="portalWhatsApp.href" target="_blank" rel="noopener noreferrer">
              {{ portalWhatsApp.displayNumber }} <span aria-hidden="true">↗</span>
            </a>
          </li>
        </ul>
      </div>
      <div class="inquiry-main inquiry-fallback">
        <h2>{{ copy.heading }}</h2>
        <p>{{ copy.fallbackHint }}</p>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, defineAsyncComponent } from 'vue'
import type { PortalLocale } from '../../i18n/locale'
import { portalEmail, portalPhones, portalWhatsApp } from '../site/contacts'

const props = defineProps<{ locale: PortalLocale }>()
const modules = import.meta.glob('../inquiry/PortalInquiryForm.vue')
const loader = modules['../inquiry/PortalInquiryForm.vue'] as (() => Promise<unknown>) | undefined
const InquiryForm = loader ? defineAsyncComponent(loader as () => Promise<any>) : null

const copyByLocale = {
  zh: {
    eyebrow: '联系我们', question: '想了解哪类产品？',
    intro: '告诉我们您的工况和产品需求，我们将为您提供选型建议。',
    channelPhone: '电话', channelEmail: '邮箱',
    heading: '填写您的信息，我们会第一时间联系您',
    fallbackHint: '请通过电话、邮箱或 WhatsApp 联系我们，获取设备选型与报价建议。'
  },
  en: {
    eyebrow: 'Contact us', question: 'What products do you need?',
    intro: 'Tell us about your site and requirements. We can help you choose a model.',
    channelPhone: 'Phone', channelEmail: 'Email',
    heading: 'Leave your details and we’ll get back to you as soon as possible',
    fallbackHint: 'Call, email or message us on WhatsApp for equipment selection and pricing.'
  },
  ru: {
    eyebrow: 'Свяжитесь с нами', question: 'Какая продукция вам нужна?',
    intro: 'Расскажите об условиях работы и требованиях. Мы поможем подобрать модель.',
    channelPhone: 'Телефон', channelEmail: 'Электронная почта',
    heading: 'Оставьте свои данные, и мы свяжемся с вами как можно скорее',
    fallbackHint: 'Позвоните, напишите на почту или в WhatsApp, чтобы подобрать технику и узнать цены.'
  }
} as const
const copy = computed(() => copyByLocale[props.locale])
</script>

<style scoped>
/* 静态兜底面板复用旧 PortalInquiryForm 的留资区版式。 */
.portal-inquiry { padding-block: var(--home-spacing); }
.portal-inquiry--inline { position: relative; isolation: isolate; }
.portal-inquiry--inline::before {
  content: "";
  position: absolute;
  inset: 0 0 0 61%;
  background: #24312c url('/images/hero-a-1280.webp') center / cover;
  z-index: -1;
}
.inquiry-inline {
  display: grid;
  grid-template-columns: 45fr 55fr;
  gap: 6%;
  align-items: center;
}
.inquiry-aside h2 { margin: 16px 0 24px; }
.inquiry-aside h2 + p { text-wrap: balance; color: var(--color-text-secondary); font-size: var(--text-intro); line-height: 1.65; }
.inquiry-channels { list-style: none; margin-top: 40px; }
.inquiry-channels li {
  border-top: 1px solid var(--color-border);
  padding-block: 20px;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}
.inquiry-channels__label { width: 32%; color: var(--color-text-secondary); }
.inquiry-channels a { font-size: var(--text-lg); font-weight: 500; overflow-wrap: anywhere; }
.inquiry-channels a:hover { color: var(--color-primary-600); }
.inquiry-main {
  color: white;
  background: linear-gradient(135deg, var(--color-primary-600), var(--color-primary-700));
  padding: clamp(28px, 3.5vw, 54px);
  border-radius: var(--radius-xl);
}
.inquiry-fallback h2 { color: white; margin: 0 0 16px; }
.inquiry-fallback p { color: #ffffffdc; line-height: 1.7; }
.inquiry-main :focus-visible { outline-color: white; }
@media (max-width: 900px) {
  .inquiry-inline { grid-template-columns: minmax(0, 1fr); gap: 24px; }
  .portal-inquiry--inline::before { inset: 52% 0 0; }
  .inquiry-channels { margin-top: 20px; }
  .inquiry-channels li { padding-block: 12px; }
  .inquiry-channels__label { min-width: 90px; }
  .inquiry-main { padding: 24px 18px; }
}
@media (max-width: 480px) {
  .inquiry-channels a { font-size: 16px; }
}
</style>