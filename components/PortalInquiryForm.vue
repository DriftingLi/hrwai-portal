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
        <label>
          {{ labels.contact }}
          <input v-model="contact" type="text" name="contact" required maxlength="160" :readonly="status === 'sending'" />
        </label>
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

const copy = {
  zh: {
    heading: '填写您的信息，我们会第一时间联系您',
    open: '留下联系方式', close: '关闭',
    name: '称呼', contact: '联系方式',
    message: '需求', submit: '提交', sending: '提交中…', sent: '已收到您的需求，我们会尽快联系您。',
    invalid: '请填写称呼、联系方式和需求。', limited: '提交过于频繁，请稍后再试。',
    failed: '暂时无法提交，请稍后再试或通过页脚邮箱联系我们。'
  },
  en: {
    heading: 'Leave your details and we’ll get back to you as soon as possible',
    open: 'Leave your contact details', close: 'Close',
    name: 'Name', contact: 'Contact details',
    message: 'What do you need?', submit: 'Send inquiry', sending: 'Sending…', sent: 'We’ve received your inquiry and will be in touch soon.',
    invalid: 'Please enter your name, contact details, and message.', limited: 'Too many submissions. Please try again shortly.',
    failed: 'We couldn’t send your inquiry. Please try again later or use the email address in the footer.'
  },
  ru: {
    heading: 'Оставьте свои данные, и мы свяжемся с вами как можно скорее',
    open: 'Оставить контакты', close: 'Закрыть',
    name: 'Как к вам обращаться', contact: 'Контактные данные',
    message: 'Ваш запрос', submit: 'Отправить запрос', sending: 'Отправка…', sent: 'Мы получили ваш запрос и скоро свяжемся с вами.',
    invalid: 'Укажите имя, контактные данные и текст запроса.', limited: 'Слишком много запросов. Попробуйте чуть позже.',
    failed: 'Не удалось отправить запрос. Попробуйте позже или напишите на электронную почту, указанную внизу страницы.'
  }
}
const labels = computed(() => copy[props.locale])
const dialog = ref<HTMLDialogElement>()
const confirmation = ref<HTMLParagraphElement>()
const name = ref('')
const contact = ref('')
const message = ref('')
const status = ref<'idle' | 'sending' | 'sent' | 'invalid' | 'limited' | 'failed'>('idle')

async function submit() {
  if (status.value === 'sending') return

  const body = { name: name.value.trim(), contact: contact.value.trim(), message: message.value.trim() }
  if (!body.name || !body.contact || !body.message) {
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

.inquiry-form label {
  display: grid;
  gap: 4px;
  font-weight: 600;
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
</style>
