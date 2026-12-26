<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'
import type { PortalLocale } from '../../i18n/locale'

const props = defineProps<{ locale: PortalLocale; apiBase: string }>()
const emit = defineEmits<{ preparing: [value: boolean] }>()
const t = {
  zh: { add: '添加设备照片', hint: '选填 · 最多 5 张，每张 10 MB 以内', guide: '拍照指南', remove: '移除', preparing: '正在处理照片…', invalid: '请选择最多 5 张 JPG、PNG 或 WebP 照片，每张不超过 10 MB。', failed: '照片上传失败，请重试，或移除照片后提交。', privacy: '提交时上传，仅供工作人员评估车况。' },
  en: { add: 'Add photos', hint: 'Optional · Up to 5 photos, 10 MB each', guide: 'Photo guide', remove: 'Remove', preparing: 'Preparing photos…', invalid: 'Choose up to 5 JPG, PNG or WebP photos, 10 MB each.', failed: 'Upload failed. Try again or remove the photos to continue.', privacy: 'Photos are sent on submission for private assessment only.' },
  ru: { add: 'Добавить фото', hint: 'Необязательно · До 5 фото по 10 МБ', guide: 'Как снять', remove: 'Удалить', preparing: 'Подготовка фото…', invalid: 'Выберите до 5 фото JPG, PNG или WebP не более 10 МБ каждое.', failed: 'Не удалось загрузить фото. Повторите попытку или удалите фото.', privacy: 'Фото передаются при отправке заявки только для оценки техники.' }
}[props.locale]
const items = ref<{ file: Blob; url: string }[]>([])
const input = ref<HTMLInputElement>()
const error = ref('')
const preparing = ref(false)
let ticket = ''
let disposed = false

async function compress(file: File) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 10 * 1024 * 1024) throw Error()
  const image = await createImageBitmap(file)
  const canvas = document.createElement('canvas')
  const scale = Math.min(1, 1600 / Math.max(image.width, image.height))
  canvas.width = Math.max(1, Math.round(image.width * scale))
  canvas.height = Math.max(1, Math.round(image.height * scale))
  try {
    const context = canvas.getContext('2d')!
    context.fillStyle = 'white'
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.drawImage(image, 0, 0, canvas.width, canvas.height)
  } finally {
    image.close()
  }
  return new Promise<Blob>((resolve, reject) => canvas.toBlob(
    blob => blob && blob.size <= 2 * 1024 * 1024 ? resolve(blob) : reject(Error()), 'image/jpeg', 0.82))
}

async function add() {
  const files = Array.from(input.value?.files ?? [])
  if (!files.length) return
  input.value!.value = ''
  error.value = ''
  preparing.value = true
  emit('preparing', true)
  try {
    if (items.value.length + files.length > 5) throw Error()
    const batch: Blob[] = []
    for (const file of files) batch.push(await compress(file))
    if (!disposed) {
      ticket = ''
      for (const file of batch) items.value.push({ file, url: URL.createObjectURL(file) })
    }
  } catch {
    error.value = t.invalid
  } finally {
    preparing.value = false
    emit('preparing', false)
  }
}

function remove(index: number) {
  URL.revokeObjectURL(items.value[index]!.url)
  items.value.splice(index, 1)
  ticket = ''
  error.value = ''
}
onBeforeUnmount(() => {
  disposed = true
  for (const item of items.value) URL.revokeObjectURL(item.url)
})

async function upload(): Promise<string | null> {
  if (!items.value.length || ticket) return ticket
  error.value = ''
  const body = new FormData()
  for (const item of items.value) body.append('photos', item.file, 'equipment.jpg')
  try {
    const endpoint = new URL(props.apiBase + '/api/portal/buyback/photos')
    if (endpoint.origin === location.origin) throw Error()
    const result = await fetch(endpoint, { method: 'POST', body, credentials: 'omit', redirect: 'error', signal: AbortSignal.timeout(60000) })
    if (!result.ok) throw Error()
    const { data } = await result.json()
    if (typeof data?.ticket !== 'string' || !data.ticket) throw Error()
    ticket = data.ticket
    return ticket
  } catch {
    error.value = t.failed
    return null
  }
}
defineExpose({ upload, invalidate: () => { ticket = '' } })
</script>

<template>
  <div class="photos">
    <input ref="input" type="file" accept="image/jpeg,image/png,image/webp" multiple hidden @change="add">
    <div class="row">
      <button type="button" class="add" :disabled="preparing || items.length >= 5" @click="input?.click()">
        <svg viewBox="0 0 24 24" width="19" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M3 6h4l2-3h6l2 3h4v14H3Z"/><circle cx="12" cy="13" r="4"/></svg>
        {{ t.add }} <span>{{ items.length }}/5</span>
      </button>
      <a href="#photos">{{ t.guide }} ↓</a>
    </div>
    <div v-if="items.length" class="previews">
      <button v-for="(item, i) in items" :key="item.url" type="button" :aria-label="t.remove + ' ' + (i + 1)" @click="remove(i)">
        <img :src="item.url" alt=""><span aria-hidden="true">×</span>
      </button>
    </div>
    <p role="status">{{ preparing ? t.preparing : items.length ? t.privacy : t.hint }}</p>
    <p v-if="error" role="alert">{{ error }}</p>
  </div>
</template>

<style scoped>
.photos { margin-block: 14px; font-size: 14px; }
.row, .add { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.row { justify-content: space-between; }
button { cursor: pointer; font: inherit; border: none; border-radius: 7px; }
button:disabled { opacity: .6; cursor: default; }
.add { padding: 9px 12px; border: 1px dashed var(--color-primary-400); background: var(--color-primary-50); }
.add, a { color: var(--color-primary-700); }
p { font-size: 13px; color: #54675f; margin-top: 6px; }
[role=alert] { color: #a22118; }
.previews { display: grid; grid-template-columns: repeat(5, 1fr); gap: 8px; margin: 12px 0; }
.previews button { position: relative; aspect-ratio: 1; overflow: hidden; }
img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.previews span { position: absolute; right: 0; top: 0; width: 24px; background: #08291dd9; color: white; font-size: 16px; }
</style>
