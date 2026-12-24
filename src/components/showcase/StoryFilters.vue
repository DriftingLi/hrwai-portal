<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import StoryIcon from './StoryIcon.vue'
import { storyLabels } from '../../content/showcase'
import type { PortalLocale } from '../../i18n/locale'

const props = defineProps<{
  locale: PortalLocale
  query: Record<string, string>
  total: number
  options: (key: string) => string[]
  name: (key: string, v: string) => string | undefined
  busy: boolean
}>()
const emit = defineEmits<{ change: [key: string, value: string]; reset: [] }>()
const t = computed(() => storyLabels(props.locale))
const fields = ['type', 'category', 'industry', 'country'] as const
const active = computed(() => [...fields, 'q'].filter(k => props.query[k]))
const search = ref('')
const region = ref('')
const expanded = reactive<Record<string, boolean>>({})
watch(
  () => props.query.q,
  v => { search.value = v || '' },
  { immediate: true },
)
const mobile = ref(false)
const panel = ref<HTMLDialogElement | null>(null)
let mq: MediaQueryList | undefined
function reset() {
  region.value = ''
  search.value = ''
  emit('reset')
}
function closePanel() {
  panel.value?.close?.()
}
function resize() {
  mobile.value = Boolean(mq?.matches)
  if (!mobile.value) closePanel()
}
onMounted(() => {
  mq = matchMedia('(max-width:767px)')
  resize()
  mq.addEventListener?.('change', resize)
})
onBeforeUnmount(() => {
  mq?.removeEventListener?.('change', resize)
})
function choices(k: string) {
  const values = props.options(k)
  if (k === 'country' && region.value)
    return values.filter(v => props.name(k, v)?.toLowerCase().includes(region.value.toLowerCase()))
  return expanded[k] || mobile.value ? values : values.filter((v, i) => i < 6 || props.query[k] === v)
}
</script>

<template>
  <div class="controls" :aria-busy="busy">
    <component :is="mobile ? 'dialog' : 'div'" ref="panel" class="panel" :aria-label="t.filter">
      <header v-if="mobile">
        <strong>{{ t.filter }}</strong><button @click="closePanel()" :aria-label="t.apply">×</button>
      </header>
      <div v-for="k in fields" :key="k" class="row">
        <strong>{{ t[k] }}</strong>
        <div class="choices">
          <button :aria-pressed="!query[k]" @click="emit('change', k, '')">{{ t.any }}</button>
          <button
            v-for="v in choices(k)"
            :key="v"
            :aria-pressed="query[k] === v"
            @click="emit('change', k, query[k] === v ? '' : v)"
          >
            {{ name(k, v) }}
          </button>
          <input
            v-if="k === 'country' && options(k).length > 8"
            v-model.trim="region"
            type="search"
            :aria-label="t.country"
            :placeholder="t.country"
          />
        </div>
        <button
          v-if="options(k).length > 6 && !mobile"
          class="more"
          :aria-expanded="!!expanded[k]"
          @click="expanded[k] = !expanded[k]"
        >
          {{ expanded[k] ? t.less : t.expand }} {{ expanded[k] ? '−' : '+' }}
        </button>
      </div>
      <footer v-if="mobile">
        <button @click="reset">{{ t.reset }}</button><button class="apply" @click="closePanel()">{{ t.apply }} ({{ total }})</button>
      </footer>
    </component>
    <div class="tools">
      <button v-if="mobile" class="apply" @click="panel?.showModal?.()">
        <StoryIcon name="filter" />{{ t.filter }} ({{ active.length }})
      </button>
      <strong aria-live="polite">{{ busy ? '…' : total }} {{ t.results }}</strong>
      <form @submit.prevent="emit('change', 'q', search.trim())">
        <input v-model="search" type="search" :placeholder="t.q" :aria-label="t.q" /><button :aria-label="t.q">
          <StoryIcon name="search" />
        </button>
      </form>
    </div>
    <div v-if="active.length" class="selected">
      <button v-for="k in active" :key="k" @click="emit('change', k, '')">
        {{ k === 'q' ? query[k] : name(k, query[k]!) }} ×</button><button class="more" @click="reset">
        {{ t.reset }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.controls {
  --green: var(--color-primary-700);
  margin-bottom: 32px;
}
.panel {
  background: #f5f7f6;
  padding: 10px clamp(16px, 2vw, 36px);
  border: 0;
  color: inherit;
}
.row {
  display: grid;
  grid-template-columns: clamp(100px, 10vw, 162px) 1fr auto;
  gap: 12px;
  padding: 15px 0;
}
.row + .row {
  border-top: 1px solid #dce4df;
}
.row strong {
  padding: 7px 0;
}
.choices,
.tools,
.selected,
header,
footer,
form {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
button,
input {
  font: inherit;
  border: none;
  background: transparent;
  padding: 8px 16px;
  border-radius: 3px;
  color: inherit;
  line-height: 1.4;
}
button {
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  justify-content: center;
}
button:hover,
.selected button {
  background: #e2eee8;
  color: var(--green);
}
button[aria-pressed='true'],
.apply,
form button {
  background: var(--green);
  color: white;
}
.more {
  color: var(--green);
  align-self: start;
}
input {
  min-width: 0;
  background: white;
  border: 1px solid #d9e1dc;
  width: 150px;
}
.tools,
footer,
header {
  justify-content: space-between;
  margin-top: 24px;
}
.selected {
  margin-top: 14px;
}
form {
  gap: 0;
  flex-wrap: nowrap;
}
form input {
  width: clamp(240px, 23vw, 400px);
  height: 46px;
  border-radius: 3px 0 0 3px;
}
form button {
  height: 46px;
  border-radius: 0 3px 3px 0;
}
@media (max-width: 767px) {
  .panel {
    margin: auto 0 0 auto;
    position: fixed;
    inset: 0;
    width: min(94%, 440px);
    max-width: none;
    height: 100dvh;
    max-height: none;
    overscroll-behavior: contain;
  }
  .panel::backdrop {
    background: #02171188;
  }
  .row {
    display: block;
  }
  .choices {
    margin-top: 10px;
  }
  button {
    padding: 9px 12px;
  }
  footer,
  header {
    position: sticky;
    bottom: -10px;
    background: #f5f7f6;
    padding: 10px 0;
    margin: 0;
  }
  header {
    top: -10px;
  }
  form {
    width: 100%;
    margin-top: 10px;
  }
  form input {
    flex: 1;
  }
}
</style>