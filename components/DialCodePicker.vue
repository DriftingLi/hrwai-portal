<template>
  <div ref="picker" class="dial" @keydown.esc.stop.prevent="close">
    <button ref="trigger" type="button" class="dial-trigger" :disabled="disabled"
      :aria-label="label + (selected ? ' ' + selected.name + ' +' + selected.code : '')"
      :aria-expanded="expanded" aria-haspopup="listbox" @click="expanded ? close() : open()"
      @keydown.down.prevent="open">
      <template v-if="selected"><small>{{ selected.id }}</small> +{{ selected.code }}</template>
      <template v-else>{{ label }}</template>
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <path d="m3 6 5 5 5-5" stroke="currentColor" stroke-width="1.6" />
      </svg>
    </button>
    <div v-if="expanded" class="dial-panel">
      <input ref="search" v-model="query" type="search" role="combobox" autocomplete="off"
        :placeholder="copy.search" :aria-label="copy.search" aria-expanded="true" :aria-controls="listId"
        :aria-activedescendant="matches[active] ? listId + '-' + active : undefined"
        @keydown.down.prevent="move(1)" @keydown.up.prevent="move(-1)" @keydown.enter.prevent="choose(active)" />
      <ul :id="listId" ref="list" role="listbox" tabindex="-1" :aria-label="label">
        <li v-for="(item, index) in matches" :id="listId + '-' + index" :key="item.id"
          role="option" :aria-selected="item.id === modelValue" :class="{ active: index === active }"
          @mousedown.prevent @click="choose(index)">
          <small>{{ item.id }}</small><span>{{ item.name }}</span><strong>+{{ item.code }}</strong>
        </li>
      </ul>
      <p v-if="!matches.length" role="status">{{ copy.empty }}</p>
    </div>
  </div>
</template>

<script lang="ts">
import { getCountries, getCountryCallingCode, type CountryCode } from 'libphonenumber-js/min'
import type { PortalLocale } from '~/utils/portalLocale'

function buildRegions(locale: PortalLocale) {
  const names = new Intl.DisplayNames(locale, { type: 'region' })
  const english = new Intl.DisplayNames('en', { type: 'region' })
  return getCountries().map(id => {
    const name = names.of(id) ?? id
    return { id, name, code: getCountryCallingCode(id), keywords: [id, name, english.of(id)].join(' ').toLowerCase() }
  }).sort((left, right) => Number(left.code) - Number(right.code))
}

const cache = new Map<PortalLocale, ReturnType<typeof buildRegions>>()
</script>

<script setup lang="ts">
const props = defineProps<{ locale: PortalLocale, label: string, disabled: boolean, modelValue: CountryCode | '' }>()
const emit = defineEmits<{ select: [id: CountryCode, name: string] }>()
const copy = computed(() => ({
  zh: { search: '搜索国家、地区或区号', empty: '未找到匹配的地区' },
  en: { search: 'Search country, region or code', empty: 'No matching regions' },
  ru: { search: 'Страна, регион или код', empty: 'Нет совпадений' }
})[props.locale])
const listId = useId()
const picker = ref<HTMLDivElement>()
const trigger = ref<HTMLButtonElement>()
const search = ref<HTMLInputElement>()
const list = ref<HTMLUListElement>()
const expanded = ref(false)
const query = ref('')
const active = ref(0)
const regions = computed(() => {
  const locale = props.locale
  if (!cache.has(locale)) cache.set(locale, buildRegions(locale))
  return cache.get(locale)!
})
const selected = computed(() => props.modelValue && regions.value.find(item => item.id === props.modelValue))
const matches = computed(() => {
  const term = query.value.trim().toLowerCase().replace(/^\+/, '')
  if (!term) return regions.value
  return regions.value.filter(item => item.code.startsWith(term) || item.keywords.includes(term))
    .sort((left, right) => Number(right.id.toLowerCase() === term) - Number(left.id.toLowerCase() === term))
})

function move(delta: number) {
  active.value = Math.max(0, Math.min(active.value + delta, matches.value.length - 1))
  list.value?.children[active.value]?.scrollIntoView({ block: 'nearest' })
}

watch(query, () => {
  active.value = 0
  if (list.value) list.value.scrollTop = 0
})

async function open() {
  query.value = ''
  expanded.value = true
  await nextTick()
  search.value?.focus()
  active.value = regions.value.findIndex(item => item.id === props.modelValue)
  move(0)
}

function close() {
  expanded.value = false
  trigger.value?.focus()
}

watch(expanded, (visible, previous, onCleanup) => {
  if (!visible) return
  function dismissOutside(event: Event) {
    if (picker.value && !event.composedPath().includes(picker.value)) expanded.value = false
  }
  document.addEventListener('pointerdown', dismissOutside, true)
  document.addEventListener('focusin', dismissOutside, true)
  onCleanup(() => {
    document.removeEventListener('pointerdown', dismissOutside, true)
    document.removeEventListener('focusin', dismissOutside, true)
  })
})

function choose(index: number) {
  const item = matches.value[index]
  if (!item) return
  close()
  emit('select', item.id, item.name)
}
</script>

<style scoped>
.dial { position: relative; flex: none; }
.dial-trigger {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  height: 52px;
  min-width: 104px;
  padding-inline: 12px;
  font: inherit;
  font-variant-numeric: tabular-nums;
  color: inherit;
  background: var(--dial-bg, transparent);
  border: 1px solid var(--dial-border, var(--color-border-dark));
  border-radius: 6px;
  cursor: pointer;
}
.dial-trigger:hover, .dial-trigger[aria-expanded="true"] { border-color: currentColor; }
.dial-trigger[aria-expanded="true"] svg { transform: rotate(180deg); }
small { font-size: 12px; font-weight: 600; opacity: .78; }
.dial-panel {
  position: absolute;
  z-index: 3;
  top: calc(100% + 6px);
  left: 0;
  width: min(340px, 100cqi);
  padding: 10px;
  border-radius: 12px;
  border: 1px solid var(--color-border);
  background: white;
  color: var(--color-text-primary);
  box-shadow: 0 12px 36px #07140f30;
}
.dial-panel input {
  width: 100%;
  padding: 10px;
  font: inherit;
  background: #f5f8f6;
  border: 1px solid var(--color-border);
  border-radius: 6px;
  outline-color: var(--color-primary-600);
}
ul { max-height: min(220px, 32dvh); overflow-y: auto; overscroll-behavior: contain; margin: 6px 0 0; padding: 0; }
li {
  display: grid;
  grid-template-columns: 26px 1fr auto;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  padding: 6px 10px;
  border-radius: 6px;
  cursor: pointer;
  content-visibility: auto;
  contain-intrinsic-size: auto 32px;
}
li.active, li:hover { background: #edf6f1; }
li[aria-selected="true"] { box-shadow: inset 3px 0 var(--color-primary-600); }
strong { color: var(--color-primary-700); font-variant-numeric: tabular-nums; }
p { padding: 12px; }
@media (max-width: 480px) {
  .dial-trigger { min-width: 88px; gap: 4px; padding-inline: 6px; }
}
</style>
