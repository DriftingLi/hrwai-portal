<template>
  <footer id="footer" class="portal-footer">
    <div class="portal-shell">
      <div class="footer-grid">
        <div>
          <NuxtLink :to="homePath" class="footer-brand">{{ identity.brand }}</NuxtLink>
          <p class="footer-description">{{ identity.description }}</p>
        </div>

        <div>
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
              <img :src="portalWechatQr" :alt="labels.accountQr" width="72" height="72" loading="lazy" />
              <figcaption>{{ labels.account }}</figcaption>
            </figure>
            <figure>
              <img src="/images/小程序.png" :alt="labels.miniQr" width="72" height="72" loading="lazy" />
              <figcaption>{{ labels.mini }}</figcaption>
            </figure>
          </div>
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
import { portalEmail, portalPhones, portalWechatQr } from '~/config/portalContacts'
import { usePortalLocale } from '~/composables/usePortalLocale'

const { locale, identity, homePath, archivePath } = usePortalLocale()
const footerLabels = {
  zh: {
    location: '中国 · 广州', hours: '服务热线 09:00–18:00', links: '快速链接', wechat: '扫码关注',
    account: '公众号', accountQr: '公众号二维码', mini: '小程序', miniQr: '小程序二维码'
  },
  en: {
    location: 'Guangzhou, China', hours: 'Service hours 09:00–18:00 (China time)', links: 'Explore', wechat: 'Find us on WeChat',
    account: 'Official account', accountQr: 'WeChat official account QR code', mini: 'Mini program', miniQr: 'WeChat mini program QR code'
  },
  ru: {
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
  background: var(--surface-dark);
  color: #d6d3cd;
  font-size: 14px;
  line-height: 1.6;
}

.footer-grid {
  display: grid;
  grid-template-columns: 1.25fr 1.15fr 1fr 1fr;
  gap: 32px;
  padding: 48px 0 32px;
}

.footer-grid > div {
  min-width: 0;
}

.footer-brand {
  color: white;
  font-size: 19px;
  font-weight: 700;
}

.footer-description {
  margin-top: 12px;
  max-width: 29ch;
}

.footer-grid h2 {
  color: white;
  font-size: 15px;
  margin-bottom: 10px;
}

.footer-grid a:not(.footer-brand) {
  display: block;
  width: fit-content;
  overflow-wrap: anywhere;
}

.footer-grid a:hover,
.footer-legal a:hover {
  text-decoration: underline;
  text-underline-offset: 4px;
}

.footer-phones {
  margin: 3px 0;
}

.footer-qr,
.footer-legal {
  display: flex;
  flex-wrap: wrap;
  gap: 12px 18px;
}

.footer-qr img {
  object-fit: contain;
  background: white;
  display: block;
}

.footer-qr figcaption {
  margin-top: 5px;
  font-size: 12px;
}

.footer-legal {
  border-top: 1px solid #4b4942;
  padding: 17px 0 20px;
  font-size: 12px;
}

@media (max-width: 880px) {
  .footer-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 26px 20px;
  }
}

@media (max-width: 420px) {
  .footer-grid {
    grid-template-columns: 1fr;
  }
}
</style>
