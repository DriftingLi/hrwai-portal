<template>
  <component :is="buttonOnly ? 'div' : 'section'" :id="buttonOnly ? undefined : 'inquiry'"
    :class="{ 'portal-inquiry': !buttonOnly, 'portal-inquiry--inline': inline }"
    :aria-labelledby="buttonOnly ? undefined : 'portal-inquiry-title'">
    <div :class="inline ? 'portal-shell inquiry-inline' : buttonOnly ? undefined : 'portal-shell inquiry-panel'">
      <div v-if="inline" class="inquiry-aside">
        <p class="portal-eyebrow">{{ labels.eyebrow }}</p>
        <h2 id="portal-inquiry-title">{{ labels.question }}</h2>
        <p>{{ labels.intro }}</p>
        <ul class="inquiry-channels">
          <li>
            <span class="inquiry-channels__label">{{ labels.channelPhone }}</span>
            <a :href="portalPhones[0].href">{{ locale === 'zh' ? portalPhones[0].local : portalPhones[0].international }}</a>
          </li>
          <li>
            <span class="inquiry-channels__label">{{ labels.channelEmail }}</span>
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

      <template v-else-if="!dialogOnly">
        <h2 v-if="!buttonOnly" id="portal-inquiry-title">{{ labels.heading }}</h2>
        <button class="portal-btn inquiry-button" type="button" aria-haspopup="dialog" @click="open">
          {{ labels.open }} <span class="portal-btn__arrow" aria-hidden="true">→</span>
        </button>
      </template>
      <component :is="inline ? 'div' : 'dialog'" ref="dialog" :class="inline ? 'inquiry-main' : 'inquiry-dialog'" :aria-labelledby="dialogTitleId">
        <div class="inquiry-dialog-heading">
          <h2 :id="dialogTitleId">{{ labels.open }}</h2>
          <button v-if="!inline" class="inquiry-close" type="button" :aria-label="labels.close" @click="dialog?.close()">
            <span aria-hidden="true">×</span>
          </button>
        </div>
        <p v-if="status === 'sent'" ref="confirmation" role="status" tabindex="-1">{{ labels.sent }}</p>
        <form v-else class="inquiry-form" :aria-busy="status === 'sending'" @submit.prevent="submit">
          <label>
            {{ labels.name }}
            <input ref="nameInput" v-model="name" name="name" autocomplete="name" required maxlength="80" :readonly="status === 'sending'" :autofocus="!inline" />
          </label>
          <div class="inquiry-contact">
            <div class="contact-methods" role="group" :aria-label="labels.contact">
              <button v-for="method in ['whatsapp', 'email'] as const" :key="method" type="button"
                :aria-pressed="channel === method" :disabled="status === 'sending'"
                @click="channel = method; contactTouched = false">
                {{ method === 'whatsapp' ? 'WhatsApp' : labels.channelEmail }}
              </button>
            </div>
            <div class="contact-entry">
              <DialCodePicker v-if="channel === 'whatsapp'" :model-value="region" :locale="locale"
                :label="labels.code" :disabled="status === 'sending'" @select="fillCountry" />
              <input
                ref="contactInput" v-model="contacts[channel]" name="contact" required maxlength="160"
                :type="channel === 'email' ? 'email' : 'tel'" :autocomplete="channel === 'email' ? 'email' : 'tel-national'"
                :aria-label="channel === 'email' ? labels.channelEmail : labels.number"
                :placeholder="channel === 'email' ? labels.channelEmail : labels.number"
                autocapitalize="off" spellcheck="false" :readonly="status === 'sending'"
                :aria-invalid="contactError ? 'true' : undefined"
                :aria-describedby="contactError ? contactErrorId : undefined"
                @blur="contactTouched = true" @invalid="contactTouched = true"
              />
            </div>
            <p v-if="contactError" :id="contactErrorId" class="inquiry-error" role="alert">{{ contactError }}</p>
          </div>
          <div class="inquiry-details-row">
            <label>
              {{ labels.country }}
              <input ref="countryInput" v-model="country" name="country" autocomplete="country-name" required maxlength="80" :readonly="status === 'sending'" />
            </label>
            <label>
              {{ labels.industry }}
              <input v-model="industry" name="industry" maxlength="120" :readonly="status === 'sending'" />
            </label>
          </div>
          <label>
            {{ labels.message }}
            <textarea v-model="message" name="message" rows="4" required maxlength="2000" :readonly="status === 'sending'" />
          </label>
          <p v-if="status === 'invalid' || status === 'limited' || status === 'failed'" class="inquiry-error" role="alert">
            {{ labels[status] }}
          </p>
          <button class="portal-btn inquiry-button" type="submit" :disabled="status === 'sending'">
            {{ status === 'sending' ? labels.sending : labels.submit }} <span class="portal-btn__arrow" aria-hidden="true">→</span>
          </button>
        </form>
      </component>
    </div>
  </component>
</template>

<script setup lang="ts">
// 询盘表单 island：只通过 fetch 提交到同源 POST /api/portal/inquiries（不调用任何公开读接口）。
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, useId } from 'vue'
import { getCountryCallingCode, parsePhoneNumberFromString, type CountryCode } from 'libphonenumber-js/min'
import type { PortalLocale } from '../../i18n/locale'
import DialCodePicker from './DialCodePicker.vue'
import { portalEmail, portalPhones, portalWhatsApp } from './contacts'
import { INQUIRY_OPEN_EVENT } from './events'

export interface InquirySource { source_type: string; source_code: string }
const props = withDefaults(defineProps<{
  locale: PortalLocale
  subject?: string
  source?: InquirySource
  buttonOnly?: boolean
  dialogOnly?: boolean
  inline?: boolean
}>(), { subject: '', buttonOnly: false, dialogOnly: false, inline: false })

const dialogTitleId = useId()
const contactErrorId = useId()

const emailPattern = /^[a-z0-9!#$%&'*+=?_/`{|}~-]+(?:.[a-z0-9!#$%&'*+=?_/`{|}~-]+)*@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?.)+[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i

const copy = {
  zh: {
    question: '想了解哪类产品？', intro: '告诉我们您的工况和产品需求，我们将为您提供选型建议。',
    heading: '填写您的信息，我们会第一时间联系您',
    eyebrow: '联系我们',
    channelPhone: '电话', channelEmail: '邮箱',
    open: '留下联系方式', close: '关闭',
    name: '称呼', contact: '联系方式',
    code: '区号', number: 'WhatsApp 号码', country: '国家或地区', industry: '行业',
    contactRequired: '请输入联系方式。', contactInvalid: '请输入有效的 WhatsApp 号码或邮箱。',
    message: '需求', submit: '提交需求', sending: '提交中…', sent: '已收到您的需求，我们会尽快联系您。',
    invalid: '请填写称呼、国家或地区和需求。', limited: '提交过于频繁，请稍后再试。',
    failed: '暂时无法提交，请稍后再试或通过页脚邮箱联系我们。'
  },
  en: {
    question: 'What products do you need?', intro: 'Tell us about your site and requirements. We can help you choose a model.',
    heading: 'Leave your details and we’ll get back to you as soon as possible',
    eyebrow: 'Contact us',
    channelPhone: 'Phone', channelEmail: 'Email',
    open: 'Leave your contact details', close: 'Close',
    name: 'Name', contact: 'Contact details',
    code: 'Dial code', number: 'WhatsApp number', country: 'Country or region', industry: 'Industry',
    contactRequired: 'Enter your contact details.', contactInvalid: 'Enter a valid WhatsApp number or email address.',
    message: 'What do you need?', submit: 'Send inquiry', sending: 'Sending…', sent: 'We’ve received your inquiry and will be in touch soon.',
    invalid: 'Enter your name, country or region, and message.', limited: 'Too many submissions. Please try again shortly.',
    failed: 'We couldn’t send your inquiry. Please try again later or use the email address in the footer.'
  },
  ru: {
    question: 'Какая продукция вам нужна?', intro: 'Расскажите об условиях работы и требованиях. Мы поможем подобрать модель.',
    heading: 'Оставьте свои данные, и мы свяжемся с вами как можно скорее',
    eyebrow: 'Свяжитесь с нами',
    channelPhone: 'Телефон', channelEmail: 'Электронная почта',
    open: 'Оставить контакты', close: 'Закрыть',
    name: 'Как к вам обращаться', contact: 'Контактные данные',
    code: 'Код страны', number: 'Номер WhatsApp', country: 'Страна или регион', industry: 'Отрасль',
    contactRequired: 'Укажите контактные данные.', contactInvalid: 'Укажите действительный номер WhatsApp или адрес электронной почты.',
    message: 'Ваш запрос', submit: 'Отправить запрос', sending: 'Отправка…', sent: 'Мы получили ваш запрос и скоро свяжемся с вами.',
    invalid: 'Укажите имя, страну или регион и текст запроса.', limited: 'Слишком много запросов. Попробуйте чуть позже.',
    failed: 'Не удалось отправить запрос. Попробуйте позже или напишите на электронную почту, указанную внизу страницы.'
  }
} as const
const labels = computed(() => copy[props.locale])
const dialog = ref<HTMLDialogElement | null>(null)
function open() {
  if (!props.inline) dialog.value?.showModal()
}
defineExpose({ open })
const confirmation = ref<HTMLParagraphElement | null>(null)
const nameInput = ref<HTMLInputElement | null>(null)
const contactInput = ref<HTMLInputElement | null>(null)
const countryInput = ref<HTMLInputElement | null>(null)
const name = ref('')
const channel = ref<'whatsapp' | 'email'>('whatsapp')
const contacts = reactive({ whatsapp: '', email: '' })
const region = ref<CountryCode | ''>('')
function fillCountry(id: CountryCode, countryName: string) {
  region.value = id
  country.value = countryName
  contactInput.value?.focus()
}
const contactTouched = ref(false)
const country = ref('')
const industry = ref('')
const initialMessage = () => props.subject ? props.subject + ' — ' : ''
const message = ref(initialMessage())
const status = ref<'idle' | 'sending' | 'sent' | 'invalid' | 'limited' | 'failed'>('idle')

const contact = computed(() => {
  const value = contacts[channel.value].trim()
  if (channel.value === 'email') return emailPattern.test(value) ? value : ''
  const regionCode = region.value
  if (!regionCode || !/^\+?[\d ().-]+$/.test(value)) return ''
  const phone = parsePhoneNumberFromString(value, { defaultCountry: regionCode, extract: false })
  return phone?.isPossible() && phone.countryCallingCode === getCountryCallingCode(regionCode) ? phone.number : ''
})
const contactProblem = computed(() => {
  if (!contacts[channel.value].trim()) return labels.value.contactRequired
  return contact.value ? '' : labels.value.contactInvalid
})
const contactError = computed(() => contactTouched.value ? contactProblem.value : '')

async function submit() {
  if (status.value === 'sending') return

  contactTouched.value = true
  if (contactProblem.value) {
    status.value = 'idle'
    contactInput.value?.focus()
    return
  }
  const body = {
    ...(props.source ? { ...props.source, locale: props.locale } : {}),
    name: name.value.trim(), contact: contact.value, message: message.value.trim(),
    country: country.value.trim(), industry: industry.value.trim()
  }
  if (!body.name || !body.country || !body.message || body.message === initialMessage().trim()) {
    status.value = 'invalid'
    return
  }

  status.value = 'sending'
  try {
    const response = await fetch('/api/portal/inquiries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(body)
    })
    if (response.status === 429) {
      status.value = 'limited'
      return
    }
    if (!response.ok) {
      status.value = 'failed'
      return
    }
    let payload: { data?: { sent?: boolean } } | null = null
    try {
      payload = await response.json() as { data?: { sent?: boolean } }
    } catch {
      status.value = 'failed'
      return
    }
    if (payload?.data?.sent !== true) {
      status.value = 'failed'
      return
    }
    name.value = ''
    contacts.whatsapp = ''
    contacts.email = ''
    region.value = ''
    contactTouched.value = false
    country.value = ''
    industry.value = ''
    message.value = initialMessage()
    status.value = 'sent'
    await nextTick()
    confirmation.value?.focus()
  } catch {
    status.value = 'failed'
  }
}

function onInquiryRequest() {
  if (props.inline) {
    nameInput.value?.scrollIntoView?.({ block: 'center' })
    nameInput.value?.focus()
    return
  }
  open()
}

onMounted(() => {
  window.addEventListener(INQUIRY_OPEN_EVENT, onInquiryRequest)
})
onBeforeUnmount(() => {
  window.removeEventListener(INQUIRY_OPEN_EVENT, onInquiryRequest)
})
</script>

<style scoped>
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
.inquiry-main :focus-visible { outline-color: white; }
.inquiry-dialog {
  position: fixed;
  inset: 0;
  margin: auto;
  width: min(calc(100% - 24px), 570px);
  max-height: 94dvh;
  padding: clamp(20px, 3vw, 36px);
  border-radius: var(--radius-lg);
  border: 0;
  color: var(--color-text-primary);
  overscroll-behavior: contain;
}
.inquiry-dialog::backdrop { background: #07140fc2; }
.inquiry-dialog-heading { display: flex; align-items: center; gap: 16px; justify-content: space-between; margin-bottom: 20px; }
.inquiry-dialog-heading h2 { color: inherit; font-size: clamp(23px, 2.2vw, 32px); }
.inquiry-close { font-size: 30px; border: none; color: inherit; background: none; cursor: pointer; min-width: 44px; height: 44px; }
.inquiry-form, .inquiry-details-row { display: grid; gap: 16px; }
.inquiry-details-row { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.contact-methods, .contact-entry { display: flex; gap: 10px; min-width: 0; }
.contact-methods button {
  background: none;
  color: inherit;
  font: inherit;
  padding: 6px 4px;
  border: 0;
  border-bottom: 2px solid transparent;
  cursor: pointer;
}
.contact-methods button[aria-pressed="true"] { border-color: currentColor; font-weight: 600; }
.contact-entry { container-type: inline-size; }
.inquiry-main .contact-entry { --dial-bg: #ffffff14; --dial-border: #ffffff91; }
.contact-entry input::placeholder { color: inherit; opacity: .8; }
.inquiry-form label, .inquiry-contact { display: grid; min-width: 0; gap: 6px; }
.inquiry-form :is(input, textarea) {
  min-width: 0;
  width: 100%;
  height: 52px;
  font: inherit;
  border: 1px solid var(--color-border-dark);
  border-radius: 3px;
  padding: 12px;
  color: inherit;
}
.inquiry-form textarea { height: 120px; min-height: 120px; resize: vertical; }
.inquiry-form .contact-entry input { border-radius: 6px; }
.inquiry-main :is(input, textarea) { border-color: #ffffff91; background: #ffffff14; }
.inquiry-main :is(input, textarea):focus { background: #ffffff24; }
.inquiry-error { color: #931723; background: #fff1ef; padding: 6px 10px; font-size: 14px; }
.inquiry-button { justify-self: start; min-height: 52px; padding-inline: 26px; }
.inquiry-main .inquiry-button { color: var(--color-primary-700); background: white; --btn-fill: var(--color-primary-100); }
.inquiry-panel { display: grid; gap: 20px; }
@media (max-width: 900px) {
  .inquiry-inline { grid-template-columns: minmax(0, 1fr); gap: 24px; }
  .portal-inquiry--inline::before { inset: 52% 0 0; }
  .inquiry-channels { margin-top: 20px; }
  .inquiry-channels li { padding-block: 12px; }
  .inquiry-channels__label { min-width: 90px; }
  .inquiry-main { padding: 24px 18px; }
}
@media (max-width: 480px) {
  .inquiry-details-row { grid-template-columns: minmax(0, 1fr); }
  .contact-entry input { padding-inline: 6px; }
  .inquiry-channels a { font-size: 16px; }
}
</style>
