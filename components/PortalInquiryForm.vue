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
            <input v-model="name" name="name" autocomplete="name" required maxlength="80" :readonly="status === 'sending'" :autofocus="!inline" />
          </label>
          <div class="inquiry-contact">
            <label>
              <span>{{ labels.contact }} <span class="field-note">{{ labels.required }}</span></span>
              <input
                ref="contactInput" v-model="contact" type="text" name="contact" required maxlength="160"
                autocapitalize="off" spellcheck="false" :readonly="status === 'sending'"
                :aria-invalid="contactError ? 'true' : undefined"
                :aria-describedby="contactError ? contactHintId + ' ' + contactErrorId : contactHintId"
                @blur="contactTouched = true" @invalid="contactTouched = true"
              />
            </label>
            <small :id="contactHintId" class="field-note">{{ labels.contactHint }}</small>
            <p v-if="contactError" :id="contactErrorId" class="inquiry-error" role="alert">{{ contactError }}</p>
          </div>
          <div class="inquiry-optional">
            <label>
              <span>{{ labels.country }} <span class="field-note">{{ labels.optional }}</span></span>
              <input v-model="country" name="country" autocomplete="country-name" maxlength="80" :readonly="status === 'sending'" />
            </label>
            <label>
              <span>{{ labels.industry }} <span class="field-note">{{ labels.optional }}</span></span>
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
import { portalEmail, portalPhones, portalWhatsApp } from '~/config/portalContacts'

const props = defineProps<{ locale: 'zh' | 'en' | 'ru', buttonOnly?: boolean, dialogOnly?: boolean, inline?: boolean }>()
const dialogTitleId = useId()
const contactHintId = useId()
const contactErrorId = useId()

const emailPattern = /^[a-z0-9!#$%&'*+=?_\x2f\x60{|}~-]+(?:\.[a-z0-9!#$%&'*+=?_\x2f\x60{|}~-]+)*@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i
const phonePattern = /^\+?(?:\([0-9]+\)|[0-9])(?:[ .-]?(?:[0-9]|\([0-9]+\)))*$/

function validContact(value: string) {
  if (emailPattern.test(value)) return true
  const digits = value.replace(/\D/g, '')
  return phonePattern.test(value) && digits.length >= 7 && digits.length <= 15 &&
    (!value.startsWith('+') || !digits.startsWith('0'))
}

const copy = {
  zh: {
    question: '想了解哪类设备？', intro: '告诉我们您的工况和设备需求，我们将为您提供选型建议。',
    heading: '填写您的信息，我们会第一时间联系您',
    eyebrow: '联系我们',
    channelPhone: '电话', channelEmail: '邮箱',
    open: '留下联系方式', close: '关闭',
    name: '称呼', contact: '联系方式',
    required: '（必填）', optional: '（选填）', country: '国家', industry: '行业',
    contactHint: '填写电子邮箱、WhatsApp 号码或手机号。国际号码请带国家区号，例如 +86 138 0013 8000。',
    contactRequired: '请输入联系方式。', contactInvalid: '请输入有效的电子邮箱、WhatsApp 号码或手机号。',
    message: '需求', submit: '提交需求', sending: '提交中…', sent: '已收到您的需求，我们会尽快联系您。',
    invalid: '请填写称呼、联系方式和需求。', limited: '提交过于频繁，请稍后再试。',
    failed: '暂时无法提交，请稍后再试或通过页脚邮箱联系我们。'
  },
  en: {
    question: 'What equipment do you need?', intro: 'Tell us about your site and requirements. We can help you choose a model.',
    heading: 'Leave your details and we’ll get back to you as soon as possible',
    eyebrow: 'Contact us',
    channelPhone: 'Phone', channelEmail: 'Email',
    open: 'Leave your contact details', close: 'Close',
    name: 'Name', contact: 'Contact details',
    required: '(required)', optional: '(optional)', country: 'Country', industry: 'Industry',
    contactHint: 'Enter an email address, WhatsApp number, or mobile number. Include the country code for international numbers, e.g. +86 138 0013 8000.',
    contactRequired: 'Enter your contact details.', contactInvalid: 'Enter a valid email address, WhatsApp number, or mobile number.',
    message: 'What do you need?', submit: 'Send inquiry', sending: 'Sending…', sent: 'We’ve received your inquiry and will be in touch soon.',
    invalid: 'Please enter your name, contact details, and message.', limited: 'Too many submissions. Please try again shortly.',
    failed: 'We couldn’t send your inquiry. Please try again later or use the email address in the footer.'
  },
  ru: {
    question: 'Какая техника вам нужна?', intro: 'Расскажите об условиях работы и требованиях. Мы поможем подобрать модель.',
    heading: 'Оставьте свои данные, и мы свяжемся с вами как можно скорее',
    eyebrow: 'Свяжитесь с нами',
    channelPhone: 'Телефон', channelEmail: 'Электронная почта',
    open: 'Оставить контакты', close: 'Закрыть',
    name: 'Как к вам обращаться', contact: 'Контактные данные',
    required: '(обязательно)', optional: '(необязательно)', country: 'Страна', industry: 'Отрасль',
    contactHint: 'Укажите электронную почту, номер WhatsApp или мобильного телефона. Для международного номера укажите код страны, например +86 138 0013 8000.',
    contactRequired: 'Укажите контактные данные.', contactInvalid: 'Укажите действительный адрес электронной почты, номер WhatsApp или мобильного телефона.',
    message: 'Ваш запрос', submit: 'Отправить запрос', sending: 'Отправка…', sent: 'Мы получили ваш запрос и скоро свяжемся с вами.',
    invalid: 'Укажите имя, контактные данные и текст запроса.', limited: 'Слишком много запросов. Попробуйте чуть позже.',
    failed: 'Не удалось отправить запрос. Попробуйте позже или напишите на электронную почту, указанную внизу страницы.'
  }
}
const labels = computed(() => copy[props.locale])
const dialog = ref<HTMLDialogElement>()
function open() {
  if (!props.inline) dialog.value?.showModal()
}
defineExpose({ open })
const confirmation = ref<HTMLParagraphElement>()
const contactInput = ref<HTMLInputElement>()
const name = ref('')
const contact = ref('')
const contactTouched = ref(false)
const country = ref('')
const industry = ref('')
const message = ref('')
const status = ref<'idle' | 'sending' | 'sent' | 'invalid' | 'limited' | 'failed'>('idle')

const contactProblem = computed(() => {
  const value = contact.value.trim()
  if (!value) return labels.value.contactRequired
  return validContact(value) ? '' : labels.value.contactInvalid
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
    name: name.value.trim(), contact: contact.value.trim(), message: message.value.trim(),
    country: country.value.trim(), industry: industry.value.trim()
  }
  if (!body.name || !body.message) {
    status.value = 'invalid'
    return
  }

  status.value = 'sending'
  try {
    const response = await $fetch<{ data?: { sent?: boolean } }>('/api/portal/inquiries', {
      method: 'POST',
      body
    })
    if (response?.data?.sent !== true) {
      status.value = 'failed'
      return
    }
    name.value = ''
    contact.value = ''
    contactTouched.value = false
    country.value = ''
    industry.value = ''
    message.value = ''
    status.value = 'sent'
    await nextTick()
    confirmation.value?.focus()
  } catch (error) {
    const httpStatus = (error as { statusCode?: number }).statusCode
    status.value = httpStatus === 429 ? 'limited' : 'failed'
  }
}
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
.inquiry-form, .inquiry-optional { display: grid; gap: 16px; }
.inquiry-optional { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.inquiry-form label, .inquiry-contact { display: grid; min-width: 0; gap: 6px; }
.inquiry-form input, .inquiry-form textarea {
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
.inquiry-main :is(input, textarea) { border-color: #ffffff91; background: #ffffff14; }
.inquiry-main :is(input, textarea):focus { background: #ffffff24; }
.field-note { text-wrap: balance; font-size: 13px; opacity: .9; }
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
  .inquiry-optional { grid-template-columns: minmax(0, 1fr); }
  .inquiry-channels a { font-size: 16px; }
}
</style>
