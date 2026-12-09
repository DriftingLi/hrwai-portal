<template>
  <div class="catalog-models">
    <ul class="model-list">
      <li v-for="item in models" :key="item.id" class="model-row">
        <div class="model-image">
          <img :src="item.image" alt="" width="336" height="210" loading="lazy" decoding="async" />
        </div>
        <div class="model-info">
          <div class="model-details">
            <h3>{{ item.name[locale] }}</h3>
            <p v-if="modelOf(item)" class="model-meta">{{ modelOf(item) }}</p>
            <p v-if="descriptionOf(item)" class="model-meta">{{ descriptionOf(item) }}</p>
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
      :aria-labelledby="inquiryTitle"
      @click.self="closeInquiry"
      @close="onInquiryClosed"
    >
      <div class="inquiry-content" v-if="selected">
        <header class="inquiry-heading">
          <h2 :id="inquiryTitle">{{ copy.contact }}</h2>
          <button ref="closeButton" type="button" class="dialog-close" :aria-label="copy.close" @click="closeInquiry">×</button>
        </header>
        <div class="inquiry-product">
          <img :src="selected.image" alt="" width="88" height="64" />
          <div>
            <p class="inquiry-model">{{ selected.name[locale] }}</p>
            <p v-if="modelOf(selected)" class="model-meta">{{ modelOf(selected) }}</p>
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
            <div>
              <dt>WhatsApp · {{ portalWhatsApp.name }}</dt>
              <dd>
                <a :href="portalWhatsApp.href" target="_blank" rel="noopener noreferrer">
                  {{ portalWhatsApp.displayNumber }}
                </a>
              </dd>
            </div>
          </dl>
          <figure class="inquiry-qr">
            <img :src="portalWhatsApp.qr" alt="" width="112" height="112" />
            <figcaption>{{ copy.whatsappQr }}</figcaption>
          </figure>
        </div>
        <PortalInquiryForm class="inquiry-follow-up" :locale="locale" button-only />
      </div>
    </dialog>
  </div>
</template>

<script setup lang="ts">
import type { PortalProduct } from '~/api/portalProducts'
import { portalEmail, portalPhones, portalWhatsApp } from '~/config/portalContacts'
import type { PortalLocale } from '~/utils/portalLocale'

const props = defineProps<{ models: PortalProduct[], locale: PortalLocale }>()
const labels = {
  zh: { inquiry: '咨询此设备', contact: '产品咨询', close: '关闭', phone: '电话', email: '电子邮箱', whatsappQr: '扫码用 WhatsApp 联系' },
  en: { inquiry: 'Inquire', contact: 'Product inquiry', close: 'Close', phone: 'Phone', email: 'Email', whatsappQr: 'Scan to chat on WhatsApp' },
  ru: { inquiry: 'Запросить информацию', contact: 'Консультация по технике', close: 'Закрыть', phone: 'Телефон', email: 'Электронная почта', whatsappQr: 'Сканируйте для чата в WhatsApp' }
}
const copy = computed(() => labels[props.locale])
const inquiryTitle = useId()
const inquiryDialog = ref<HTMLDialogElement | null>(null)
const closeButton = ref<HTMLButtonElement | null>(null)
const selected = ref<PortalProduct | null>(null)
let activatedBy: HTMLElement | null = null

function modelOf(item: PortalProduct) {
  return item.model_i18n?.[props.locale] || item.model
}

function descriptionOf(item: PortalProduct) {
  return item.description_i18n?.[props.locale] || item.description
}

function productName(item: PortalProduct) {
  return [item.name[props.locale], modelOf(item)].filter(Boolean).join(' · ')
}

async function openInquiry(item: PortalProduct, event: MouseEvent) {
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
.catalog-models {
  margin-top: 12px;
}

.model-list {
  list-style: none;
}

.model-row {
  display: grid;
  grid-template-columns: minmax(0, clamp(58px, 16vw, 148px)) minmax(0, 1fr);
  align-items: start;
  gap: clamp(10px, 2vw, 24px);
  padding-block: clamp(10px, 1.7vw, 20px);
  border-top: 1px solid var(--color-border-light);
}

.model-image {
  aspect-ratio: 16 / 10;
  position: relative;
  overflow: hidden;
  border-radius: 4px;
  background: var(--surface-card-alt);
}

.model-image img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: contain;
  padding: clamp(4px, 0.8vw, 10px);
  mix-blend-mode: multiply;
}

.model-info {
  display: flex;
  align-items: center;
  align-self: center;
  flex-wrap: wrap;
  gap: 4px clamp(10px, 1.6vw, 22px);
  overflow-wrap: anywhere;
}

.model-details {
  flex: 1 1 200px;
  min-width: 0;
  display: grid;
  justify-items: start;
  gap: 4px;
}

.model-info h3 {
  font-size: clamp(14px, 1.7vw, 21px);
}

.model-meta {
  width: fit-content;
  max-width: 100%;
  padding: 2px 7px;
  background: var(--color-primary-50);
  font-family: var(--font-mono);
  font-size: 12px;
  color: var(--color-primary-700);
  white-space: pre-line;
  overflow-wrap: anywhere;
}

.inquiry-button {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  max-width: 100%;
  min-height: 44px;
  padding: 4px 0;
  background: transparent;
  border: 0;
  color: var(--color-primary-700);
  font: inherit;
  font-size: 13px;
  font-weight: 700;
  text-align: start;
  cursor: pointer;
}

.inquiry-button:is(:hover, :focus-visible) {
  text-decoration: underline;
  text-underline-offset: 3px;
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

.inquiry-model + .model-meta {
  margin-top: 5px;
}

.inquiry-channels {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(96px, 33%);
  align-items: start;
  gap: clamp(12px, 3vw, 24px);
  margin-top: 18px;
}

.inquiry-follow-up {
  margin-top: 16px;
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

</style>
