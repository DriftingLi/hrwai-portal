<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, useId } from 'vue'
import { equipmentCategories as catalog } from '../../catalog/equipment'
import type { PortalLocale } from '../../i18n/locale'

const props = defineProps<{ locale: PortalLocale }>()
// Keep a consistent Chinese label in the sales email regardless of display language.
const model = defineModel<string>({ required: true })
const copy = {
  zh: { label: '设备类型', search: '搜索设备类型', empty: '未找到匹配项，可选择其他设备' },
  en: { label: 'Equipment type', search: 'Search equipment', empty: 'No match. Choose Other equipment below.' },
  ru: { label: 'Тип техники', search: 'Поиск техники', empty: 'Нет совпадений. Выберите «Другая техника».' }
}[props.locale]
const other = { zh: '其他设备', en: 'Other equipment', ru: 'Другая техника' }
const options = [
  { zh: '叉车', en: 'Forklift', ru: 'Вилочный погрузчик' },
  { zh: '电动叉车', en: 'Electric forklift', ru: 'Электропогрузчик' },
  { zh: '内燃叉车', en: 'Diesel / LPG forklift', ru: 'Погрузчик с ДВС' },
  { zh: '前移式叉车', en: 'Reach truck', ru: 'Ричтрак' },
  { zh: '堆高车', en: 'Stacker', ru: 'Штабелёр' },
  { zh: '托盘搬运车（地牛）', en: 'Pallet truck', ru: 'Тележка для поддонов' },
  { zh: '仓储搬运设备', en: 'Warehouse equipment', ru: 'Складская техника' },
  catalog.excavators.label, catalog.loaders.label, catalog.bulldozers.label,
  catalog['motor-graders'].label, catalog['road-rollers'].label, catalog.pavers.label,
  catalog['cold-planers'].label, catalog['drill-rigs'].label, catalog['mining-trucks'].label,
  catalog['specialty-trucks'].label,
  { zh: '起重机（吊车）', en: 'Crane', ru: 'Кран' },
  { zh: '高空作业平台', en: 'Aerial work platform', ru: 'Подъёмная платформа' },
  other
]
const selected = computed(() => options.find(item => item.zh === model.value) ?? other)
const query = ref('')
const matches = computed(() => {
  const term = query.value.trim().toLowerCase()
  return options.filter(item => Object.values(item).some(label => label.toLowerCase().includes(term)))
})
const rows = computed(() => matches.value.length ? matches.value : [other])
const opened = ref(false)
const active = ref(0)
const root = ref<HTMLElement>()
const trigger = ref<HTMLButtonElement>()
const search = ref<HTMLInputElement>()
const list = ref<HTMLElement>()
const id = useId()

function outside(event: PointerEvent) {
  if (!root.value?.contains(event.target as Node)) close()
}
function close(restore = false) {
  opened.value = false
  document.removeEventListener('pointerdown', outside)
  if (restore) trigger.value?.focus()
}
onBeforeUnmount(() => document.removeEventListener('pointerdown', outside))

function reveal() {
  nextTick(() => {
    const menu = list.value
    const row = menu?.children[active.value] as HTMLElement | undefined
    if (!menu || !row) return
    const bottom = row.offsetTop + row.offsetHeight
    if (row.offsetTop < menu.scrollTop) menu.scrollTop = row.offsetTop
    else if (bottom > menu.scrollTop + menu.clientHeight) menu.scrollTop = bottom - menu.clientHeight
  })
}
async function open() {
  query.value = ''
  active.value = options.indexOf(selected.value)
  opened.value = true
  document.addEventListener('pointerdown', outside)
  await nextTick()
  search.value?.focus({ preventScroll: true })
  reveal()
}
function move(delta: number) {
  active.value = (active.value + delta + rows.value.length) % rows.value.length
  reveal()
}
function choose(index: number) {
  model.value = rows.value[index]!.zh
  close(true)
}
</script>

<template>
  <div ref="root" class="picker" @keydown.esc.stop.prevent="close(true)" @keydown.tab="close()">
    <span :id="id + '-label'">{{ copy.label }}</span>
    <button ref="trigger" type="button" :aria-labelledby="id + '-label ' + id + '-value'" aria-haspopup="listbox"
      :aria-expanded="opened" @click="opened ? close() : open()" @keydown.down.prevent="open">
      <span :id="id + '-value'">{{ selected[locale] }}</span>
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m3 6 5 5 5-5" stroke="currentColor" stroke-width="1.6"/></svg>
    </button>
    <div v-if="opened" class="panel">
      <input ref="search" v-model="query" type="search" role="combobox" autocomplete="off"
        :placeholder="copy.search" :aria-label="copy.search" aria-expanded="true" :aria-controls="id"
        :aria-activedescendant="id + '-' + active" @input="active = 0; reveal()"
        @keydown.down.prevent="move(1)" @keydown.up.prevent="move(-1)"
        @keydown.enter.prevent="!$event.isComposing && choose(active)" />
      <p v-if="!matches.length" role="status">{{ copy.empty }}</p>
      <ul :id="id" ref="list" role="listbox" :aria-label="copy.label">
        <li v-for="(item, index) in rows" :id="id + '-' + index" :key="item.zh" role="option"
          :aria-selected="item.zh === model" :class="{ active: index === active }"
          @mousedown.prevent @click="choose(index)">{{ item[locale] }}</li>
      </ul>
    </div>
  </div>
</template>

<style scoped>
.picker { position: relative; min-width: 0; font-size: 14px; }
button, input {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 4px;
  width: 100%;
  background: white;
  color: inherit;
  border: 1px solid #cfd9d4;
  border-radius: 6px;
  font: inherit;
  padding: 10px;
  min-height: 46px;
}
button { margin-top: 6px; cursor: pointer; }
button span { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
svg { flex: none; }
.panel {
  position: absolute;
  z-index: 3;
  top: calc(100% + 4px);
  width: min(320px, 100vw - 84px);
  background: white;
  border: 1px solid #cfd9d4;
  border-radius: 10px;
  padding: 10px;
  box-shadow: 0 10px 32px #092e2626;
}
ul { position: relative; list-style: none; max-height: min(220px, 32dvh); overflow-y: auto; overscroll-behavior: contain; margin-top: 8px; }
li, p { padding: 9px 10px; border-radius: 5px; }
li { cursor: pointer; }
li.active, li:hover { background: var(--color-primary-50); color: var(--color-primary-700); }
li[aria-selected=true] { font-weight: 700; color: var(--color-primary-700); }
li[aria-selected=true]::after { content: '✓'; float: right; }
@media(max-width: 520px) {
  .panel { width: 100%; }
  button, input { font-size: 16px; }
}
</style>
