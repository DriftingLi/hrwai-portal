<template>
  <footer id="footer" class="portal-footer">
    <div class="portal-shell">
      <div class="footer-grid">
        <div>
          <a :href="homePath" class="footer-brand">
            <PortalBrandPair :locale="locale" />
          </a>
          <p class="footer-description">{{ identity.description }}</p>
          <p>{{ labels.location }}</p>
        </div>
        <nav class="footer-links" :aria-label="labels.links">
          <h2>{{ labels.links }}</h2>
          <a :href="homePath + '#about'">{{ identity.about }}</a>
          <a :href="catalogPath">{{ identity.products }}</a>
          <a :href="archivePath">{{ identity.featured }}</a>
          <a :href="externalMallUrl" target="_blank" rel="noopener noreferrer">
            {{ identity.name }} <span aria-hidden="true">↗</span>
          </a>
        </nav>
        <section class="footer-reach">
          <h2>{{ identity.contact }}</h2>
          <div class="footer-phones">
            <span>{{ labels.hours }}</span>
            <a v-for="phone in portalPhones" :key="phone.href" :href="phone.href">
              {{ locale === 'zh' ? phone.local : phone.international }}
            </a>
          </div>
          <a :href="'mailto:' + portalEmail">{{ portalEmail }}</a>
          <a class="footer-chat" :href="portalWhatsApp.href" target="_blank" rel="noopener noreferrer">
            {{ labels.chat }} <span aria-hidden="true">↗</span>
            <span class="footer-whatsapp-number">{{ portalWhatsApp.displayNumber }}</span>
          </a>
          <div class="footer-qr">
            <figure class="footer-whatsapp-qr">
              <img :src="portalWhatsApp.qr" :alt="labels.whatsappQr" width="124" height="124" loading="lazy" />
              <figcaption>WhatsApp</figcaption>
            </figure>
            <figure>
              <img :src="portalWechatQr" :alt="labels.accountQr" width="124" height="124" loading="lazy" />
              <figcaption>{{ labels.account }}</figcaption>
            </figure>
            <figure>
              <img src="/images/小程序.png" :alt="labels.miniQr" width="124" height="124" loading="lazy" />
              <figcaption>{{ labels.mini }}</figcaption>
            </figure>
          </div>
        </section>
      </div>
      <div class="footer-legal">
        <span>© 2026 {{ identity.company }}</span>
        <a v-if="icp" href="https://beian.miit.gov.cn/#/Integrated/index" target="_blank" rel="noopener noreferrer" lang="zh-CN">{{ icp }}</a>
      </div>
    </div>
    <button v-show="showTop" class="back-top" type="button" :aria-label="topLabel" @click="backToTop">
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <path d="m5 15 7-7 7 7" />
      </svg>
    </button>
  </footer>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { portalIdentity } from '../../i18n/copy'
import { archivePaths, homePaths, productCatalogPaths, type PortalLocale } from '../../i18n/locale'
import PortalBrandPair from './PortalBrandPair.vue'
import { externalMallUrl, portalEmail, portalPhones, portalWechatQr, portalWhatsApp } from './contacts'

const props = defineProps<{ locale: PortalLocale; icp: string }>()

const footerLabels = {
  zh: {
    chat: '发起 WhatsApp 聊天', whatsappQr: 'Harry 的 WhatsApp 二维码',
    location: '中国 · 广州', hours: '服务热线 09:00–18:00', links: '快速链接',
    account: '公众号', accountQr: '公众号二维码', mini: '小程序', miniQr: '小程序二维码'
  },
  en: {
    chat: 'Chat on WhatsApp', whatsappQr: 'QR code for Harry’s WhatsApp',
    location: 'Guangzhou, China', hours: 'Service hours 09:00–18:00 (China time)', links: 'Explore',
    account: 'WeChat official account', accountQr: 'WeChat official account QR code', mini: 'WeChat mini program', miniQr: 'WeChat mini program QR code'
  },
  ru: {
    chat: 'Написать в WhatsApp', whatsappQr: 'QR-код WhatsApp для связи с Гарри',
    location: 'Гуанчжоу, Китай', hours: 'Часы работы: 09:00–18:00 (UTC+8)', links: 'Полезные ссылки',
    account: 'Официальный аккаунт WeChat', accountQr: 'QR-код официального аккаунта WeChat',
    mini: 'Мини-приложение WeChat', miniQr: 'QR-код мини-приложения WeChat'
  }
} as const
const topLabels = { zh: '返回顶部', en: 'Back to top', ru: 'Наверх' } as const

const labels = computed(() => footerLabels[props.locale])
const identity = computed(() => portalIdentity[props.locale])
const homePath = computed(() => homePaths[props.locale])
const archivePath = computed(() => archivePaths[props.locale])
const catalogPath = computed(() => productCatalogPaths[props.locale])
const topLabel = computed(() => topLabels[props.locale])

const showTop = ref(false)
const reducedMotion = () => typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

function backToTop() {
  document.querySelector<HTMLElement>('.header-brand')?.focus({ preventScroll: true })
  window.scrollTo({ top: 0, behavior: reducedMotion() ? 'instant' : 'smooth' })
}

let onScroll: (() => void) | undefined
onMounted(() => {
  onScroll = () => { showTop.value = window.scrollY > window.innerHeight }
  onScroll()
  window.addEventListener('scroll', onScroll, { passive: true })
})
onUnmounted(() => {
  if (onScroll) window.removeEventListener('scroll', onScroll)
})
</script>

<style scoped>
/* 页脚视觉样式沿用旧 PortalFooter：矿区远景 + 深色遮罩、三栏、返回顶部。 */
.portal-footer {
  margin-top: var(--home-spacing);
  border-radius: 32px 32px 0 0;
  background: linear-gradient(#08120feb, #09140dd9), var(--footer-bg) url('/images/hero-b-1672.webp') center / cover;
  color: var(--color-text-on-dark);
  overflow-wrap: anywhere;
  line-height: 1.7;
}
.portal-shell { width: calc(100% - 2 * var(--home-gutter)); }
.footer-grid {
  display: grid;
  grid-template-columns: 1.15fr .8fr 1.05fr;
  gap: 7%;
  padding-block: var(--home-spacing);
}
.footer-brand { display: block; width: min(100%, 390px); background: white; padding: 6px; border-radius: var(--radius-md); }
.footer-description { margin-block: 24px 18px; }
h2 { color: white; font-size: 22px; margin-bottom: 12px; }
.footer-links, .footer-reach { display: grid; align-content: start; gap: 12px; }
.footer-phones { display: grid; gap: 4px; }
.footer-qr { display: grid; grid-template-columns: repeat(3, minmax(0, 124px)); gap: 12px; margin-top: 8px; }
.footer-whatsapp-number { display: block; }
figcaption { margin-top: 6px; text-align: center; font-size: var(--text-sm); overflow-wrap: anywhere; }
figure { margin: 0; }
figure img { width: 100%; height: auto; }
a { transition: color var(--duration-hover); }
a:hover { color: var(--color-primary-200); }
:focus-visible { outline-color: white; }
.footer-legal {
  padding: 26px 48px;
  border-top: 1px solid #ffffff36;
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px 24px;
  font-size: var(--text-sm);
  text-align: center;
}
.back-top {
  position: fixed;
  z-index: var(--z-fixed);
  bottom: max(16px, env(safe-area-inset-bottom));
  right: 16px;
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border: 1px solid #ffffff66;
  background: var(--color-primary-600);
  color: white;
  border-radius: var(--radius-button);
  cursor: pointer;
}
.back-top:hover { background: var(--btn-fill); }
@media (max-width: 900px) {
  .footer-grid { grid-template-columns: 1fr 1fr; gap: 40px; }
  .footer-grid > div { grid-column: 1 / -1; }
}
@media (max-width: 600px) {
  .portal-footer { border-radius: 20px 20px 0 0; }
  .footer-grid { grid-template-columns: minmax(0, 1fr); gap: 32px; }
  .footer-reach { grid-row: 2; }
  .footer-legal { padding-inline: 16px; padding-bottom: 68px; }
  .back-top { right: 8px; }
}
</style>