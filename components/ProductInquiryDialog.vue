<template>
  <dialog
    ref="inquiryDialog"
    class="inquiry-dialog"
    :aria-labelledby="inquiryTitle"
    @click.self="back"
    @cancel.self.prevent="back"
    @keydown.esc="onEscape"
    @close="onInquiryClosed"
  >
    <div class="inquiry-content" v-if="selected">
      <header class="inquiry-heading">
        <h2 :id="inquiryTitle">{{ enlarged ? productName(selected) : copy.contact }}</h2>
        <button ref="closeButton" type="button" class="dialog-close" :aria-label="copy.close" @click="back">×</button>
      </header>
      <button ref="photoButton" type="button" class="product-photo" :class="{ enlarged, 'detail-zoom': enlarged }" :aria-pressed="enlarged"
        :aria-label="enlarged ? shrinkLabels[locale] : zoomLabels[locale]" @click="togglePhoto">
        <span class="photo-viewport">
          <img :src="currentPhoto(selected)" :alt="productName(selected)" />
        </span>
        <svg width="36" height="36" viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
          <circle cx="16" cy="16" r="8" />
          <path d="m22 22 6 6M12 16h8" />
          <path v-if="!enlarged" d="M16 12v8" />
        </svg>
      </button>
      <div v-if="enlarged" class="preview-actions">
        <ProductPhotoPicker v-if="selected.images && selected.images.length > 1" v-model="photoIndex"
          :images="selected.images" :label="productName(selected)" />
        <button type="button" class="portal-btn" @click="showInquiry">{{ copy.inquiry }} →</button>
      </div>
      <div v-show="!enlarged" class="inquiry-details">
        <ProductPhotoPicker v-if="selected.images && selected.images.length > 1" v-model="photoIndex"
          :images="selected.images" :label="productName(selected)" />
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
        <PortalInquiryForm class="inquiry-follow-up" :locale="locale" button-only />
      </div>
    </div>
  </dialog>
</template>

<script setup lang="ts">
import type { PortalProduct } from '~/api/portalProducts'
import { portalEmail, portalPhones, portalWhatsApp } from '~/config/portalContacts'
import type { PortalLocale } from '~/utils/portalLocale'

const props = defineProps<{ locale: PortalLocale }>()
const labels = {
  zh: { inquiry: '联系我们', contact: '产品咨询', close: '关闭', phone: '电话', email: '电子邮箱', whatsappQr: '扫码用 WhatsApp 联系' },
  en: { inquiry: 'Contact us', contact: 'Product inquiry', close: 'Close', phone: 'Phone', email: 'Email', whatsappQr: 'Scan to chat on WhatsApp' },
  ru: { inquiry: 'Связаться с нами', contact: 'Консультация по технике', close: 'Закрыть', phone: 'Телефон', email: 'Электронная почта', whatsappQr: 'Сканируйте для чата в WhatsApp' }
}
const copy = computed(() => labels[props.locale])
const photoIndex = ref(0)
function currentPhoto(item: PortalProduct) {
  return item.images?.[photoIndex.value] ?? item.image
}
const enlarged = ref(false)
const photoButton = ref<HTMLButtonElement>()
const shrinkLabels = { zh: '缩小产品图', en: 'Zoom out', ru: 'Уменьшить фото техники' }
let inquiryScroll = 0
const zoomLabels = { zh: '放大产品图', en: 'Enlarge product image', ru: 'Увеличить фото техники' }
const inquiryTitle = useId()
const inquiryDialog = ref<HTMLDialogElement | null>(null)
const closeButton = ref<HTMLButtonElement | null>(null)
const selected = ref<PortalProduct | null>(null)
let activatedBy: HTMLElement | null = null

function modelOf(item: PortalProduct) {
  return item.model_i18n?.[props.locale] || item.model
}

function productName(item: PortalProduct) {
  return [item.name[props.locale], modelOf(item)].filter(Boolean).join(' · ')
}

async function openInquiry(item: PortalProduct, event: MouseEvent, index = 0) {
  photoIndex.value = index
  enlarged.value = false
  inquiryScroll = 0
  selected.value = item
  activatedBy = event.currentTarget as HTMLElement
  await nextTick()
  const dialog = inquiryDialog.value
  if (!dialog || dialog.open) return
  dialog.showModal()
  closeButton.value?.focus()
}

function togglePhoto() {
  if (enlarged.value) return back()
  inquiryScroll = inquiryDialog.value?.scrollTop ?? 0
  enlarged.value = true
}

async function showInquiry() {
  enlarged.value = false
  await nextTick()
  if (inquiryDialog.value) inquiryDialog.value.scrollTop = inquiryScroll
  photoButton.value?.focus({ preventScroll: true })
}

function onEscape(event: KeyboardEvent) {
  if (!enlarged.value) return
  event.preventDefault()
  showInquiry()
}

function back() {
  if (enlarged.value) return showInquiry()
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
.preview-actions {
  grid-column: 1 / -1;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  justify-content: center;
  gap: 12px 24px;
}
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
  width: min(1040px, calc(100% - 28px));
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
  display: grid;
  grid-template-columns: minmax(0, 1fr) clamp(340px, 35vw, 390px);
  gap: 18px 30px;
  padding: clamp(16px, 2.5vw, 28px);
}

.inquiry-heading {
  grid-column: 1 / -1;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 0;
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

.product-photo {
  position: relative;
  border: 0;
  border-radius: var(--radius-lg);
  background: #f6f8f7;
  min-height: clamp(360px, 54dvh, 530px);
  cursor: zoom-in;
  overflow: hidden;
}
.photo-viewport { position: absolute; inset: 0; overflow: auto; overscroll-behavior: contain; }
.product-photo img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: contain;
  mix-blend-mode: multiply;
}
.product-photo svg {
  position: absolute;
  right: 8px;
  bottom: 8px;
  color: var(--color-primary-700);
  background: #ffffffed;
  border-radius: 50%;
}
.product-photo.enlarged {
  grid-column: 1 / -1;
  min-height: max(220px, calc(100dvh - 244px));
  cursor: zoom-out;
}
.inquiry-details { align-self: center; min-width: 0; }
.inquiry-product { padding-bottom: 16px; border-bottom: 1px solid var(--color-border-light); }
.inquiry-model { font-size: clamp(20px, 2vw, 26px); }
@media (max-width: 800px) {
  .inquiry-content { grid-template-columns: minmax(0, 1fr); gap: 14px; }
  .product-photo { min-height: clamp(220px, 38dvh, 380px); }
  .product-photo.enlarged { min-height: min(110vw, 62dvh); }
  .product-photo.detail-zoom img { max-width: none; width: 170%; height: auto; min-height: 100%; }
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
