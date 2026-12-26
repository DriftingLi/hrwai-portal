<script setup lang="ts">
import { nextTick, onMounted, ref } from 'vue'
import { parsePhoneNumberFromString } from 'libphonenumber-js/min'
import { sendInquiry } from './send-inquiry'
import BuybackPhotos from './BuybackPhotos.vue'
import EquipmentPicker from './EquipmentPicker.vue'
import type { PortalLocale } from '../../i18n/locale'

const { locale = 'zh', apiBase = '' } = defineProps<{ locale?: PortalLocale; apiBase?: string }>()
const photoPicker = ref<InstanceType<typeof BuybackPhotos>>()
const preparing = ref(false)
const trade = ref(false)
const replacement = ref('')
const tradeCopy = {
  zh: ['我想以旧换新', '意向新设备或型号', '正在上传照片…'],
  en: ['I’m interested in a trade-in', 'Desired equipment or model', 'Uploading photos…'],
  ru: ['Хочу обменять технику с доплатой', 'Желаемая техника или модель', 'Загрузка фото…']
}[locale]
let requestId = ''
onMounted(() => {
  const model = new URLSearchParams(location.search).get('trade')
  if (model) {
    trade.value = true
    replacement.value = model.trim().slice(0, 160)
  }
})
const country = ref(locale === 'zh' ? '中国' : '')
const t = {
  zh: {
    sent: '已收到估价申请', follow: '我们会电话联系您核实设备情况。如有需要，可在回电后补充照片。',
    guide: '查看拍照指南', title: '申请人工估价', modes: ['单台出售', '批量处置'],
    country: '国家或地区', location: '设备所在地', city: '省 / 市', quantity: '预计数量（台）', total: '多种设备可填写总数，无需逐台登记',
    name: '您的称呼', person: '怎么称呼您', phone: '联系电话', number: '手机号或带区号的座机',
    list: '补充设备清单', details: '补充车况', optional: '选填', notes: '补充说明',
    fleet: '可粘贴各类设备的型号和数量，也可在回电后提供清单', unit: '品牌型号、出厂年份、工作小时数、能否正常使用',
    invalid: '请检查联系电话，座机请加区号。', limited: '提交过于频繁，请稍后再试。', failed: '未能提交，请重试或电话咨询。',
    sending: '正在提交…', submit: '申请回电'
  },
  en: {
    sent: 'Request received', follow: 'We’ll call to discuss your equipment. You can share more photos during follow-up.',
    guide: 'View photo guide', title: 'Request a valuation', modes: ['One machine', 'Multiple machines'],
    country: 'Country or region', location: 'Equipment location', city: 'City or region', quantity: 'Number of machines', total: 'Total across all types',
    name: 'Your name', person: 'Name', phone: 'Phone with country code', number: '+1 202 555 0123',
    list: 'Equipment list', details: 'Condition', optional: 'optional', notes: 'Equipment details',
    fleet: 'Paste models and quantities or share a list after our call.', unit: 'Make, model, year, hours and running condition',
    invalid: 'Enter a valid number starting with + and the country code.', limited: 'Too many requests. Please try again later.', failed: 'Could not submit. Try again or call us.',
    sending: 'Sending…', submit: 'Request a call'
  },
  ru: {
    sent: 'Заявка принята', follow: 'Мы позвоним, чтобы уточнить детали. Дополнительные фото можно отправить после звонка.',
    guide: 'Как сделать фотографии', title: 'Заявка на оценку', modes: ['Одна машина', 'Несколько машин'],
    country: 'Страна или регион', location: 'Местонахождение', city: 'Город или область', quantity: 'Количество машин', total: 'Общее количество техники',
    name: 'Ваше имя', person: 'Как к вам обращаться', phone: 'Телефон с кодом страны', number: '+7 900 000 00 00',
    list: 'Список техники', details: 'Состояние', optional: 'необязательно', notes: 'Сведения о технике',
    fleet: 'Укажите модели и количество или отправьте список после звонка.', unit: 'Марка, модель, год выпуска, моточасы и состояние',
    invalid: 'Укажите номер с плюсом и кодом страны.', limited: 'Слишком много запросов. Повторите позже.', failed: 'Не удалось отправить заявку. Повторите попытку или позвоните нам.',
    sending: 'Отправляем…', submit: 'Заказать звонок'
  }
}[locale]

const batch = ref(false)
const quantity = ref<number | ''>('')
const equipment = ref('叉车')
const city = ref('')
const name = ref('')
const phone = ref('')
const notes = ref('')
const uploading = ref(false)
const status = ref<'idle' | 'sending' | 'sent' | 'limited' | 'failed' | 'invalid'>('idle')
const phoneInput = ref<HTMLInputElement>()
const confirmation = ref<HTMLElement>()

async function submit() {
  if (preparing.value || status.value === 'sending' || status.value === 'sent') return
  const number = parsePhoneNumberFromString(phone.value, { defaultCountry: locale === 'zh' ? 'CN' : undefined, extract: false })
  if (!number?.isPossible() || number.ext) {
    status.value = 'invalid'
    phoneInput.value?.focus()
    return
  }
  const message = [
    '【二手设备回收】' + (batch.value ? '批量处置' : '单台出售'),
    '设备类型：' + equipment.value,
    '数量：' + (batch.value ? quantity.value : 1) + ' 台',
    '设备所在地：' + city.value,
    trade.value && '以旧换新：' + replacement.value,
    notes.value && '补充说明：' + notes.value
  ].filter(Boolean).join('\n')
  status.value = 'sending'
  requestId ||= crypto.randomUUID()
  uploading.value = true
  const ticket = photoPicker.value ? await photoPicker.value.upload() : ''
  uploading.value = false
  if (ticket === null) {
    status.value = 'idle'
    return
  }
  const result = await sendInquiry({
    name: name.value, contact: number.number, country: country.value, industry: '', message, locale,
    buyback: {
      request_id: requestId, ticket, equipment: equipment.value, city: city.value,
      quantity: batch.value ? Number(quantity.value) : 1, replacement: trade.value ? replacement.value : ''
    }
  }, () => photoPicker.value?.invalidate())
  status.value = result
  if (result === 'sent') {
    await nextTick()
    confirmation.value?.focus()
  }
}
</script>

<template>
  <div id="valuation" class="valuation">
    <div v-if="status === 'sent'" ref="confirmation" role="status" tabindex="-1">
      <h2>{{ t.sent }}</h2>
      <p>{{ t.follow }}</p>
      <a href="#photos">{{ t.guide }} →</a>
    </div>
    <form v-else method="post" :aria-busy="status === 'sending'" @submit.prevent="submit">
      <h2>{{ t.title }}</h2>
      <fieldset :disabled="status === 'sending'">
        <div class="modes">
          <button v-for="(label, i) in t.modes" :key="label" type="button"
            :aria-pressed="batch === Boolean(i)" @click="batch = Boolean(i)">{{ label }}</button>
        </div>
        <div class="fields">
          <EquipmentPicker v-model="equipment" :locale="locale" />
          <label>{{ t.location }}<input v-model.trim="city" name="city" :placeholder="t.city" maxlength="80" required pattern=".*\S.*"></label>
          <label v-if="locale !== 'zh'" class="quantity">{{ t.country }}<input v-model.trim="country" name="country" autocomplete="country-name" maxlength="80" required pattern=".*\S.*"></label>
          <label v-if="batch" class="quantity">{{ t.quantity }}<input v-model.number="quantity" name="quantity" type="number" min="2" max="999999" required :placeholder="t.total"></label>
          <label>{{ t.name }}<input v-model.trim="name" name="name" autocomplete="name" :placeholder="t.person" maxlength="80" required pattern=".*\S.*"></label>
          <label>{{ t.phone }}<input ref="phoneInput" v-model.trim="phone" name="phone" type="tel" required maxlength="30" autocomplete="tel"
            :placeholder="t.number" :aria-invalid="status === 'invalid'" @input="status = 'idle'"></label>
        </div>
        <label class="trade"><input v-model="trade" type="checkbox" name="trade">{{ tradeCopy[0] }}</label>
        <input v-if="trade" v-model.trim="replacement" name="replacement" :aria-label="tradeCopy[1]" :placeholder="tradeCopy[1]" required maxlength="160" pattern=".*\S.*">
        <BuybackPhotos v-if="apiBase" ref="photoPicker" :locale="locale" :api-base="apiBase" @preparing="preparing = $event" />
        <details>
          <summary>
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <path d="M13 5H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
              <path d="m10 14 1-4 8-8 3 3-8 8z" />
            </svg>
            <span>{{ batch ? t.list : t.details }}</span>
            <small>{{ t.optional }}</small>
          </summary>
          <textarea v-model.trim="notes" rows="3" maxlength="1200" :aria-label="t.notes"
            :placeholder="batch ? t.fleet : t.unit"></textarea>
        </details>
        <p v-if="status === 'invalid'" role="alert">{{ t.invalid }}</p>
        <p v-if="status === 'limited'" role="alert">{{ t.limited }}</p>
        <p v-if="status === 'failed'" role="alert">{{ t.failed }}</p>
        <button class="portal-btn" type="submit" :disabled="preparing">{{ uploading ? tradeCopy[2] : status === 'sending' ? t.sending : t.submit }} <span aria-hidden="true">→</span></button>
      </fieldset>
    </form>
  </div>
</template>

<style scoped>
.valuation {
  background: white;
  color: var(--color-text-primary);
  padding: clamp(20px, 2vw, 32px);
  border-radius: 14px;
  box-shadow: 0 18px 56px #001c1933;
  scroll-margin-top: calc(var(--header-height) + 16px);
}
h2 { font-size: 26px; margin-bottom: 20px; }
fieldset { min-width: 0; border: none; }
.modes, .fields { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); }
.modes { background: #eef3f0; padding: 4px; border-radius: 8px; }
.modes button { font: inherit; font-size: 15px; cursor: pointer; background: transparent; border: none; padding: 9px; color: #52645e; }
.modes [aria-pressed=true] { background: white; box-shadow: 0 1px 5px #083a2420; border-radius: 6px; color: var(--color-primary-700); font-weight: 700; }
.fields { align-items: end; gap: 12px; margin: 16px 0; }
.quantity { grid-column: 1/-1; }
label, details, [role=alert] { font-size: 14px; }
.trade { display: flex; align-items: center; gap: 9px; cursor: pointer; }
.trade input { width: 17px; height: 17px; accent-color: var(--color-primary-600); }
details { margin-top: 14px; border-top: 1px solid #e3ebe7; }
summary {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  list-style: none;
  font-weight: 600;
  border-radius: 6px;
  padding: 6px 4px;
}
summary::-webkit-details-marker { display: none; }
summary svg { flex: none; }
summary small { font-size: 12px; font-weight: 400; color: #566860; }
summary::after {
  content: '';
  width: 8px;
  height: 8px;
  flex: none;
  margin: 0 5px 4px auto;
  border: solid currentColor;
  border-width: 0 1.8px 1.8px 0;
  transform: rotate(45deg);
}
details[open] summary::after { transform: translateY(4px) rotate(225deg); }
summary:hover { background: var(--color-primary-50); }
summary:focus-visible { outline: 2px solid var(--color-primary-600); }
@media (prefers-reduced-motion: no-preference) {
  summary::after { transition: transform .18s ease; }
}
details:not([open]) + .portal-btn { margin-top: 6px; }
input:not([type=checkbox]), textarea {
  display: block;
  width: 100%;
  border: 1px solid #cfd9d4;
  border-radius: 6px;
  padding: 10px;
  min-height: 46px;
  font: inherit;
  color: inherit;
  background: white;
  margin-top: 6px;
  resize: vertical;
}
summary, a { color: var(--color-primary-700); cursor: pointer; }
.portal-btn { width: 100%; margin-top: 20px; min-height: 50px; }
p { margin: 12px 0; }
[role=alert] { color: #a22118; }
@media(max-width: 520px) {
  .fields { grid-template-columns: 1fr; gap: 12px; }
  input, textarea { font-size: 16px; }
}
</style>
