<template>
  <dialog
    ref="inquiryDialog"
    class="inquiry-dialog"
    :aria-labelledby="inquiryTitle"
    @click.self="back"
    @cancel.self.prevent="back"
    @close="onInquiryClosed"
  >
    <div class="inquiry-content" v-if="selected">
      <header class="inquiry-heading">
        <h2 :id="inquiryTitle">{{ copy.contact }}</h2>
        <button ref="closeButton" type="button" class="dialog-close" :aria-label="copy.close" @click="back">×</button>
      </header>
      <div class="inquiry-product">
        <p class="inquiry-model">{{ selected.name[locale] }}</p>
        <p v-if="modelOf(selected)" class="model-meta">{{ modelOf(selected) }}</p>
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
      <PortalInquiryForm class="inquiry-follow-up" :source="{ source_type: 'product', source_code: selected.id }" :locale="locale" button-only />
    </div>
  </dialog>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, useId } from 'vue'
import type { PortalProduct } from '../../catalog/types'
import type { PortalLocale } from '../../i18n/locale'
import PortalInquiryForm from './PortalInquiryForm.vue'
import { portalEmail, portalPhones, portalWhatsApp } from './contacts'

const props = defineProps<{ locale: PortalLocale }>()
const labels = {
  zh: { contact: '产品咨询', close: '关闭', phone: '电话', email: '电子邮箱', whatsappQr: '扫码用 WhatsApp 联系' },
  en: { contact: 'Product inquiry', close: 'Close', phone: 'Phone', email: 'Email', whatsappQr: 'Scan to chat on WhatsApp' },
  ru: { contact: 'Консультация по технике', close: 'Закрыть', phone: 'Телефон', email: 'Электронная почта', whatsappQr: 'Сканируйте для чата в WhatsApp' }
} as const
const copy = computed(() => labels[props.locale])
const inquiryTitle = useId()
const inquiryDialog = ref<HTMLDialogElement | null>(null)
const closeButton = ref<HTMLButtonElement | null>(null)
const selected = ref<PortalProduct | null>(null)
let activatedBy: HTMLElement | null = null

function modelOf(item: PortalProduct) {
  return item.model_i18n?.[props.locale] || item.model
}

async function openInquiry(item: PortalProduct, event: MouseEvent) {
  selected.value = item
  activatedBy = event.currentTarget instanceof HTMLElement ? event.currentTarget : null
  await nextTick()
  const dialog = inquiryDialog.value
  if (!dialog || dialog.open) return
  dialog.showModal()
  closeButton.value?.focus()
}

function back() {
  inquiryDialog.value?.close()
}

function onInquiryClosed() {
  selected.value = null
  activatedBy?.focus({ preventScroll: true })
  activatedBy = null
}

defineExpose({ openInquiry })
</script>

<style scoped>
.inquiry-heading h2 { overflow-wrap: anywhere; }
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
.inquiry-dialog {
  inset: 0;
  margin: auto;
  width: min(560px, calc(100% - 28px));
  max-width: none;
  max-height: calc(100dvh - 32px);
  overflow: auto;
  border: 1px solid var(--color-border-light);
  border-radius: var(--radius-button);
  background: var(--color-bg-card);
  color: var(--color-text-primary);
  box-shadow: 0 22px 72px rgb(25 29 31 / 24%);
}
.inquiry-dialog::backdrop {
  background: rgb(30 38 42 / 56%);
}
.inquiry-content {
  padding: clamp(16px, 2.5vw, 28px);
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
.inquiry-product { padding-bottom: 16px; border-bottom: 1px solid var(--color-border-light); }
.inquiry-model {
  font-size: clamp(18px, 2vw, 22px);
  font-weight: 700;
  line-height: 1.3;
  overflow-wrap: anywhere;
}
.inquiry-model + .model-meta { margin-top: 5px; }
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
