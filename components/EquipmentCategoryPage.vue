<template>
  <div class="portal-shell equipment-page">
    <header class="equipment-header">
      <NuxtLink :to="{ path: homePath, hash: '#products' }" class="portal-text-link">
        <span aria-hidden="true">←</span> {{ copy.allCategories }}
      </NuxtLink>
      <h1>{{ title }}</h1>
    </header>

    <ul class="model-grid">
      <li v-for="item in models" :key="item.id" class="model-card">
        <div class="model-image">
          <img :src="equipmentImage(item.id)" alt="" width="336" height="210" loading="lazy" decoding="async" />
        </div>
        <div class="model-info">
          <div class="model-details">
            <h2>{{ item.name[locale] }}</h2>
            <p v-if="item.model" class="model-code">{{ item.model }}</p>
            <p v-if="item.maker" class="model-maker">{{ item.maker[locale === 'ru' ? 'en' : locale] }}</p>
          </div>
          <button
            type="button"
            class="inquiry-button"
            aria-haspopup="dialog"
            :aria-label="copy.inquiry + ': ' + productName(item)"
            @click="openInquiry(item, $event)"
          >
            {{ copy.inquiry }} <span aria-hidden="true">→</span>
          </button>
        </div>
      </li>
    </ul>

    <dialog
      ref="inquiryDialog"
      class="inquiry-dialog"
      aria-labelledby="inquiry-title"
      @click.self="closeInquiry"
      @close="onInquiryClosed"
    >
      <div class="inquiry-content" v-if="selected">
        <header class="inquiry-heading">
          <h2 id="inquiry-title">{{ copy.contact }}</h2>
          <button ref="closeButton" type="button" class="dialog-close" :aria-label="copy.close" @click="closeInquiry">×</button>
        </header>
        <div class="inquiry-product">
          <img :src="equipmentImage(selected.id)" alt="" width="88" height="64" />
          <div>
            <p class="inquiry-model">{{ selected.name[locale] }}</p>
            <p v-if="selected.model" class="model-code">{{ selected.model }}</p>
          </div>
        </div>
        <div class="inquiry-channels">
          <dl class="inquiry-links">
            <div>
              <dt>{{ copy.phone }}</dt>
              <dd v-for="phone in portalPhones" :key="phone.href">
                <a :href="phone.href">{{ locale === 'zh' ? phone.local : phone.international }}</a>
              </dd>
            </div>
            <div>
              <dt>{{ copy.email }}</dt>
              <dd><a :href="'mailto:' + portalEmail">{{ portalEmail }}</a></dd>
            </div>
          </dl>
          <figure class="inquiry-qr">
            <img :src="portalWechatQr" alt="" width="112" height="112" />
            <figcaption>{{ copy.wechat }}</figcaption>
          </figure>
        </div>
      </div>
    </dialog>
  </div>
</template>

<script setup lang="ts">
import { equipment, equipmentCategories, equipmentImage, isEquipmentCategory, type Equipment } from '~/config/equipment'
import { portalEmail, portalPhones, portalWechatQr } from '~/config/portalContacts'
import { usePortalAlternates } from '~/composables/usePortalAlternates'
import { usePortalLocale } from '~/composables/usePortalLocale'
import { useSiteLinks } from '~/composables/useSiteLinks'
import { productCategoryPath } from '~/utils/portalLocale'

const route = useRoute()
const { locale, homePath, identity } = usePortalLocale()
const { site } = useSiteLinks()

const category = String(route.params.category ?? '')
if (!isEquipmentCategory(category)) {
  throw createError({ statusCode: 404, statusMessage: 'Equipment category not found' })
}

const categoryInfo = equipmentCategories[category]
const models = equipment.filter(item => item.category === category)
const title = computed(() => categoryInfo.label[locale.value])
const categoryCopy = {
  zh: { allCategories: '全部类别', inquiry: '咨询此设备', contact: '产品咨询', close: '关闭', phone: '电话', email: '电子邮箱', wechat: '微信公众号' },
  en: { allCategories: 'All categories', inquiry: 'Inquire', contact: 'Product inquiry', close: 'Close', phone: 'Phone', email: 'Email', wechat: 'WeChat official account' },
  ru: { allCategories: 'Все категории', inquiry: 'Запросить информацию', contact: 'Консультация по технике', close: 'Закрыть', phone: 'Телефон', email: 'Электронная почта', wechat: 'Официальный аккаунт WeChat' }
}
const copy = computed(() => categoryCopy[locale.value])
const paths = {
  zh: productCategoryPath('zh', category),
  en: productCategoryPath('en', category),
  ru: productCategoryPath('ru', category)
}

usePortalAlternates(paths, paths.zh)
useSeoMeta({
  title,
  description: () => title.value + ' | ' + identity.value.description,
  ogTitle: title,
  ogDescription: () => identity.value.description,
  ogUrl: () => site(paths[locale.value]),
  ogImage: site(equipmentImage(categoryInfo.cover)),
  ogType: 'website'
})

const inquiryDialog = ref<HTMLDialogElement | null>(null)
const closeButton = ref<HTMLButtonElement | null>(null)
const selected = ref<Equipment | null>(null)
let activatedBy: HTMLElement | null = null

function productName(item: Equipment) {
  return [item.name[locale.value], item.model].filter(Boolean).join(' · ')
}

async function openInquiry(item: Equipment, event: MouseEvent) {
  selected.value = item
  activatedBy = event.currentTarget as HTMLElement
  await nextTick()
  const dialog = inquiryDialog.value
  if (!dialog || dialog.open) return
  dialog.showModal()
  closeButton.value?.focus()
}

function closeInquiry() {
  inquiryDialog.value?.close()
}

function onInquiryClosed() {
  selected.value = null
  activatedBy?.focus()
  activatedBy = null
}
</script>

<style scoped>
.equipment-page {
  padding-block: clamp(30px, 5vw, 68px);
}

.equipment-header {
  margin-bottom: clamp(18px, 3vw, 38px);
}

.equipment-header h1 {
  margin-top: 13px;
  font-size: clamp(27px, 4vw, 54px);
  overflow-wrap: anywhere;
}

.model-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: clamp(10px, 1.8vw, 24px);
  list-style: none;
}

.model-card {
  border: 1px solid var(--color-border-light);
  background: var(--color-bg-card);
  box-shadow: 0 4px 18px rgb(36 37 35 / 6%);
  display: flex;
  flex-direction: column;
}

.model-image {
  aspect-ratio: 16 / 10;
  position: relative;
  margin: clamp(10px, 1.4vw, 18px);
  margin-bottom: 0;
  background: #f6f5f1;
}

.model-image img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: contain;
  padding: clamp(10px, 1.6vw, 22px);
  mix-blend-mode: multiply;
}

.model-info {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: clamp(14px, 1.6vw, 22px);
  padding: clamp(14px, 2vw, 24px);
  overflow-wrap: anywhere;
}

.model-details {
  display: grid;
  justify-items: start;
  gap: 8px;
}

.model-info h2 {
  font-size: clamp(18px, 1.8vw, 24px);
}

.model-code {
  width: fit-content;
  padding: 2px 7px;
  background: var(--color-primary-50);
  font-family: var(--font-mono);
  font-size: 12px;
  color: var(--color-primary-700);
}

.model-maker {
  font-size: 14px;
  color: var(--color-text-secondary);
}

.inquiry-button {
  margin-top: auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-height: 44px;
  padding: 8px 13px;
  background: var(--color-bg-card);
  border: 1px solid var(--color-border);
  color: #303b42;
  font: inherit;
  font-size: 14px;
  font-weight: 700;
  text-align: start;
  cursor: pointer;
}

.inquiry-button:is(:hover, :focus-visible) {
  background: #303b42;
  border-color: #303b42;
  color: #fff;
}

.inquiry-dialog {
  inset: 0;
  margin: auto;
  width: min(530px, calc(100% - 28px));
  max-height: calc(100dvh - 32px);
  overflow: auto;
  border: 1px solid var(--color-border-light);
  border-radius: 10px;
  background: var(--color-bg-card);
  color: var(--color-text-primary);
  box-shadow: 0 22px 72px rgb(25 29 31 / 24%);
}

.inquiry-dialog::backdrop {
  background: rgb(30 38 42 / 56%);
}

.inquiry-content {
  padding: clamp(16px, 5vw, 28px);
}

.inquiry-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 16px;
}

.inquiry-heading h2 {
  font-size: clamp(20px, 4vw, 26px);
}

.dialog-close {
  background: var(--color-bg-page);
  border: 1px solid var(--color-border-light);
  border-radius: 50%;
  color: inherit;
  font: inherit;
  font-size: 24px;
  width: 44px;
  height: 44px;
  flex: none;
  cursor: pointer;
}

.inquiry-product {
  display: grid;
  grid-template-columns: clamp(58px, 18vw, 88px) minmax(0, 1fr);
  align-items: center;
  gap: 12px;
  padding: 10px;
  background: var(--color-bg-page);
  border: 1px solid var(--color-border-light);
  border-radius: 5px;
}

.inquiry-product img {
  width: 100%;
  height: auto;
  aspect-ratio: 88 / 64;
  object-fit: contain;
  mix-blend-mode: multiply;
}

.inquiry-model {
  font-weight: 700;
  line-height: 1.3;
  overflow-wrap: anywhere;
}

.inquiry-model + .model-code {
  margin-top: 5px;
  overflow-wrap: anywhere;
}

.inquiry-channels {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(96px, 33%);
  align-items: start;
  gap: clamp(12px, 3vw, 24px);
  margin-top: 18px;
}

.inquiry-links {
  display: grid;
  gap: 10px;
  overflow-wrap: anywhere;
}

.inquiry-links dt {
  font-size: 12px;
  color: var(--color-text-secondary);
  margin-bottom: 3px;
}

.inquiry-links a {
  display: flex;
  align-items: center;
  min-height: 36px;
  border-bottom: 1px solid var(--color-border-light);
  color: var(--color-text-primary);
  font-size: 14px;
  font-weight: 600;
}

.inquiry-links a:is(:hover, :focus-visible) {
  color: var(--color-primary-700);
}

.inquiry-qr {
  display: grid;
  justify-items: center;
  gap: 5px;
  padding: 7px;
  border: 1px solid var(--color-border-light);
  border-radius: 5px;
  text-align: center;
  overflow-wrap: anywhere;
}

.inquiry-qr img {
  display: block;
  height: auto;
  object-fit: contain;
}

.inquiry-qr figcaption {
  font-size: 12px;
  color: var(--color-text-secondary);
}

@media (max-width: 900px) {
  .model-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 560px) {
  .model-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
