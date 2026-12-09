<template>
  <component
    :is="buttonOnly ? 'div' : 'section'"
    :id="buttonOnly ? undefined : 'inquiry'"
    :class="{ 'portal-inquiry': !buttonOnly }"
    :aria-labelledby="buttonOnly ? undefined : 'portal-inquiry-title'"
  >
    <div :class="buttonOnly ? undefined : 'portal-shell inquiry-panel'">
      <h2 v-if="!buttonOnly" id="portal-inquiry-title">{{ labels.heading }}</h2>
      <button class="inquiry-button" type="button" aria-haspopup="dialog" @click="dialog?.showModal()">
        {{ labels.open }}
      </button>
    </div>

    <dialog ref="dialog" class="inquiry-dialog" :aria-labelledby="dialogTitleId">
      <div class="inquiry-dialog-heading">
        <h2 :id="dialogTitleId">{{ labels.open }}</h2>
        <button class="inquiry-close" type="button" :aria-label="labels.close" @click="dialog?.close()">
          <span aria-hidden="true">×</span>
        </button>
      </div>
      <p v-if="status === 'sent'" ref="confirmation" role="status" tabindex="-1">{{ labels.sent }}</p>
      <form v-else class="inquiry-form" :aria-busy="status === 'sending'" @submit.prevent="submit">
        <label>
          {{ labels.name }}
          <input v-model="name" name="name" autocomplete="name" required maxlength="80" :readonly="status === 'sending'" autofocus />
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
        <button class="inquiry-button" type="submit" :disabled="status === 'sending'">
          {{ status === 'sending' ? labels.sending : labels.submit }}
        </button>
      </form>
    </dialog>
  </component>
</template>

<script setup lang="ts">
const props = defineProps<{ locale: 'zh' | 'en' | 'ru', buttonOnly?: boolean }>()
const dialogTitleId = useId()
const contactHintId = useId()
const contactErrorId = useId()

const emailPattern = /^[a-z0-9!#$%&'*+=?^_\x2f\x60{|}~-]+(?:\.[a-z0-9!#$%&'*+=?^_\x2f\x60{|}~-]+)*@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i
const phonePattern = /^\+?(?:\([0-9]+\)|[0-9])(?:[ .-]?(?:[0-9]|\([0-9]+\)))*$/

function validContact(value: string) {
  if (emailPattern.test(value)) return true
  const digits = value.replace(/\D/g, '')
  return phonePattern.test(value) && digits.length >= 7 && digits.length <= 15 &&
    (!value.startsWith('+') || !digits.startsWith('0'))
}

const copy = {
  zh: {
    heading: '填写您的信息，我们会第一时间联系您',
    open: '留下联系方式', close: '关闭',
    name: '称呼', contact: '联系方式',
    required: '（必填）', optional: '（选填）', country: '国家', industry: '行业',
    contactHint: '填写电子邮箱、WhatsApp 号码或手机号。国际号码请带国家区号，例如 +86 138 0013 8000。',
    contactRequired: '请输入联系方式。', contactInvalid: '请输入有效的电子邮箱、WhatsApp 号码或手机号。',
    message: '需求', submit: '提交', sending: '提交中…', sent: '已收到您的需求，我们会尽快联系您。',
    invalid: '请填写称呼、联系方式和需求。', limited: '提交过于频繁，请稍后再试。',
    failed: '暂时无法提交，请稍后再试或通过页脚邮箱联系我们。'
  },
  en: {
    heading: 'Leave your details and we’ll get back to you as soon as possible',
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
    heading: 'Оставьте свои данные, и мы свяжемся с вами как можно скорее',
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
    if (dialog.value?.open) confirmation.value?.focus()
  } catch (error) {
    const httpStatus = (error as { statusCode?: number }).statusCode
    status.value = httpStatus === 429 ? 'limited' : 'failed'
  }
}
</script>

<style scoped>
.portal-inquiry {
  padding-block: 0 clamp(24px, 4vw, 40px);
}

.inquiry-panel {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px 24px;
  padding: 14px clamp(16px, 3vw, 28px);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-bg-card);
}

.inquiry-panel h2 {
  font-size: clamp(16px, 2vw, 20px);
  line-height: 1.4;
}

.inquiry-dialog {
  width: min(440px, calc(100% - 32px));
  max-height: calc(100% - 32px);
  overflow-y: auto;
  margin: auto;
  padding: clamp(16px, 4vw, 28px);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-bg-card);
  color: var(--color-text-primary);
}

.inquiry-dialog::backdrop {
  background: rgb(0 0 0 / 60%);
}

.inquiry-dialog-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;
}

.inquiry-dialog-heading h2 {
  font-size: 20px;
}

.inquiry-close {
  flex: 0 0 44px;
  height: 44px;
  border-radius: var(--radius-sm);
  background: var(--surface-card-alt);
  color: inherit;
  cursor: pointer;
  font-size: 24px;
}

.inquiry-form {
  display: grid;
  gap: 12px;
}

.inquiry-form label,
.inquiry-contact {
  display: grid;
  gap: 4px;
}

.inquiry-form label {
  font-weight: 600;
}

.field-note {
  color: var(--color-text-secondary);
  font-size: 13px;
  font-weight: 400;
}

.inquiry-optional {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 145px), 1fr));
  gap: 12px;
}

.inquiry-form input,
.inquiry-form textarea {
  min-width: 0;
  min-height: 44px;
  padding: 8px 10px;
  border: 1px solid var(--color-text-disabled);
  border-radius: var(--radius-sm);
  background: var(--surface-card-alt);
  color: inherit;
  font: inherit;
  font-size: 16px;
  font-weight: 400;
}

.inquiry-form textarea {
  resize: vertical;
}

.inquiry-button {
  justify-self: start;
  min-height: 44px;
  padding: 8px 20px;
  border-radius: var(--radius-sm);
  background: var(--surface-dark);
  color: var(--color-text-inverse);
  cursor: pointer;
  font: inherit;
  font-weight: 700;
}

.inquiry-button:hover:not(:disabled) {
  background: var(--surface-dark-alt);
}

.inquiry-button:disabled {
  opacity: 0.65;
  cursor: wait;
}

.inquiry-error {
  color: #a52222;
}

.inquiry-form input[aria-invalid="true"] {
  border-color: #a52222;
}
</style>
