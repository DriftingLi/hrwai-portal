<template>
  <footer id="footer" class="portal-footer">
    <div class="portal-shell">
      <div class="footer-contact">
        <div>
          <NuxtLink :to="homePath" class="footer-brand">
            <img :src="portalFullLogo" alt="和润天下 / HRWAI-TECH" width="216" height="80" loading="lazy" />
            <img
              :src="equipmentBrandLogos[locale]"
              :alt="identity.name"
              width="216"
              height="80"
              loading="lazy"
            />
          </NuxtLink>
          <p class="footer-description">{{ identity.description }}</p>
        </div>

        <section class="footer-whatsapp" aria-labelledby="footer-whatsapp-heading">
          <div>
            <h2 id="footer-whatsapp-heading">WhatsApp · {{ portalWhatsApp.name }}</h2>
            <p class="footer-whatsapp-number">{{ portalWhatsApp.displayNumber }}</p>
            <a class="footer-chat" :href="portalWhatsApp.href" target="_blank" rel="noopener noreferrer">
              {{ labels.chat }} <span aria-hidden="true">↗</span>
            </a>
          </div>
          <figure class="footer-whatsapp-qr">
            <img :src="portalWhatsApp.qr" :alt="labels.whatsappQr" width="144" height="144" loading="lazy" />
            <figcaption>{{ labels.scan }}</figcaption>
          </figure>
        </section>
      </div>

      <div class="footer-grid">
        <div>
          <h2>{{ labels.links }}</h2>
          <NuxtLink :to="{ path: homePath, hash: '#products' }">{{ identity.products }}</NuxtLink>
          <NuxtLink :to="archivePath">{{ identity.featured }}</NuxtLink>
          <a :href="externalMallUrl" target="_blank" rel="noopener noreferrer">
            {{ identity.name }} <span aria-hidden="true">↗</span>
          </a>
        </div>

        <div>
          <h2>{{ labels.wechat }}</h2>
          <div class="footer-qr">
            <figure>
              <img :src="portalWechatQr" :alt="labels.accountQr" width="96" height="96" loading="lazy" />
              <figcaption>{{ labels.account }}</figcaption>
            </figure>
            <figure>
              <img src="/images/小程序.png" :alt="labels.miniQr" width="96" height="96" loading="lazy" />
              <figcaption>{{ labels.mini }}</figcaption>
            </figure>
          </div>
        </div>

        <div class="footer-reach">
          <h2>{{ identity.contact }}</h2>
          <p>{{ labels.location }}</p>
          <p>{{ labels.hours }}</p>
          <div class="footer-phones">
            <a v-for="phone in portalPhones" :key="phone.href" :href="phone.href">
              {{ locale === 'zh' ? phone.local : phone.international }}
            </a>
          </div>
          <a :href="'mailto:' + portalEmail">{{ portalEmail }}</a>
        </div>
      </div>

      <div class="footer-legal">
        <span>© 2026 {{ identity.company }}</span>
        <a v-if="icp" href="https://beian.miit.gov.cn/#/Integrated/index" target="_blank" rel="noopener noreferrer" lang="zh-CN">{{ icp }}</a>
      </div>
    </div>
  </footer>
</template>

<script setup lang="ts">
import { externalMallUrl } from '~/config/links'
import { equipmentBrandLogos, portalFullLogo } from '~/config/portalBrand'
import { portalEmail, portalPhones, portalWechatQr, portalWhatsApp } from '~/config/portalContacts'
import { usePortalLocale } from '~/composables/usePortalLocale'

const { locale, identity, homePath, archivePath } = usePortalLocale()
const footerLabels = {
  zh: {
    chat: '发起 WhatsApp 聊天', scan: '扫码聊天', whatsappQr: 'Harry 的 WhatsApp 二维码',
    location: '中国 · 广州', hours: '服务热线 09:00–18:00', links: '快速链接', wechat: '扫码关注',
    account: '公众号', accountQr: '公众号二维码', mini: '小程序', miniQr: '小程序二维码'
  },
  en: {
    chat: 'Chat on WhatsApp', scan: 'Scan to chat', whatsappQr: 'QR code for Harry’s WhatsApp',
    location: 'Guangzhou, China', hours: 'Service hours 09:00–18:00 (China time)', links: 'Explore', wechat: 'Find us on WeChat',
    account: 'Official account', accountQr: 'WeChat official account QR code', mini: 'Mini program', miniQr: 'WeChat mini program QR code'
  },
  ru: {
    chat: 'Написать в WhatsApp', scan: 'Сканируйте для чата', whatsappQr: 'QR-код WhatsApp для связи с Гарри',
    location: 'Гуанчжоу, Китай', hours: 'Часы работы: 09:00–18:00 (UTC+8)', links: 'Полезные ссылки', wechat: 'Мы в WeChat',
    account: 'Официальный аккаунт', accountQr: 'QR-код официального аккаунта WeChat',
    mini: 'Мини-приложение', miniQr: 'QR-код мини-приложения WeChat'
  }
}
const labels = computed(() => footerLabels[locale.value])
const { public: { icp } } = useRuntimeConfig()
</script>

<style scoped>
.portal-footer {
  border-top: 1px solid var(--color-border);
  background: var(--footer-bg);
  color: var(--color-text-secondary);
  font-size: 14px;
  line-height: 1.6;
}

.footer-contact {
  display: grid;
  grid-template-columns: minmax(0, 0.8fr) minmax(0, 1.2fr);
  align-items: start;
  gap: clamp(16px, 4vw, 48px);
  padding: clamp(24px, 4vw, 48px) 0 24px;
  border-bottom: 1px solid var(--color-border);
}

.footer-brand {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 10px;
  width: fit-content;
}

.footer-brand img {
  max-width: 100%;
  height: auto;
}

.footer-description {
  margin-top: 12px;
  max-width: 29ch;
}

.footer-whatsapp {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: clamp(12px, 3vw, 32px);
  padding: clamp(14px, 3vw, 28px);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-bg-card);
}

.footer-whatsapp h2 {
  color: var(--color-text-primary);
  font-size: clamp(18px, 2vw, 24px);
}

.footer-whatsapp-number {
  margin-top: 4px;
}

.footer-chat {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  margin-top: 14px;
  padding: 8px 14px;
  border-radius: var(--radius-sm);
  background: var(--surface-dark);
  color: var(--color-text-inverse);
  font-weight: 700;
  line-height: 1.35;
}

.footer-chat:hover {
  background: var(--color-primary-700);
}

.footer-whatsapp-qr {
  width: clamp(96px, 24vw, 144px);
  text-align: center;
}

.footer-whatsapp-qr img {
  display: block;
  width: 100%;
  height: auto;
  border: 1px solid var(--color-border-light);
  border-radius: var(--radius-sm);
  background: var(--color-bg-card);
}

.footer-whatsapp-qr figcaption {
  margin-top: 5px;
  font-size: 12px;
}

.footer-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 32px;
  padding: 32px 0;
}

.footer-grid > div {
  min-width: 0;
}

.footer-grid h2 {
  margin-bottom: 6px;
  color: var(--color-text-primary);
  font-size: 15px;
  font-weight: 700;
}

.footer-grid a {
  display: flex;
  align-items: center;
  gap: 0.3em;
  width: fit-content;
  max-width: 100%;
  min-height: 44px;
  overflow-wrap: anywhere;
}

.footer-grid a:hover,
.footer-legal a:hover {
  color: var(--color-primary-700);
  text-decoration: underline;
  text-underline-offset: 4px;
}

.footer-phones {
  margin: 3px 0;
}

.footer-qr {
  display: flex;
  flex-wrap: wrap;
  gap: 12px 18px;
}

.footer-qr img {
  display: block;
  width: 96px;
  height: 96px;
  object-fit: contain;
  border: 1px solid var(--color-border-light);
  border-radius: var(--radius-sm);
  background: var(--color-bg-card);
}

.footer-qr figcaption {
  margin-top: 5px;
  font-size: 12px;
}

.footer-legal {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 18px;
  padding: 6px 0 8px;
  border-top: 1px solid var(--color-border);
  color: var(--color-text-muted);
  font-size: 12px;
}

.footer-legal a {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
}

@media (max-width: 880px) {
  .footer-contact {
    grid-template-columns: clamp(150px, 24vw, 216px) minmax(0, 1fr);
  }

  .footer-brand,
  .footer-brand img {
    width: 100%;
  }

  .footer-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 26px 20px;
  }

  .footer-reach {
    grid-column: 1 / -1;
  }
}

@media (max-width: 680px) {
  .footer-contact {
    grid-template-columns: minmax(0, 1fr);
  }

  .footer-brand {
    width: fit-content;
  }

  .footer-brand img {
    width: 216px;
  }
}

@media (max-width: 420px) {
  .footer-grid {
    grid-template-columns: minmax(0, 1fr);
  }

  .footer-reach {
    grid-column: auto;
  }
}
</style>
