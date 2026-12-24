<script setup lang="ts">
// 案例/方案页面 island：数据全部来自构建期 props 与同源静态 JSON 索引（/indexes/cases.json），不请求任何读取 API。
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, shallowRef } from 'vue'
import CaseList from './CaseList.vue'
import RichDescription from '../product/RichDescription.vue'
import ProductCatalogModels from '../product/ProductCatalogModels.vue'
import StoryFilters from './StoryFilters.vue'
import StoryGallery from './StoryGallery.vue'
import StoryGrid from './StoryGrid.vue'
import StoryIcon from './StoryIcon.vue'
import StorySections from './StorySections.vue'
import SolutionGuide from './SolutionGuide.vue'
import PortalInquiryForm from '../inquiry/PortalInquiryForm.vue'
import { productCategory, productCategoryName } from '../../catalog/taxonomy'
import { countryName, storyInfo, storyLabels, storyType, storyURL, type Story } from '../../content/showcase'
import { homePaths } from '../../i18n/locale'
import type { RawIndustry } from '../../snapshot/schema'
import { asStory } from './story-adapter'
import { queryCasesClient } from './case-query'
import { applyShowcaseRobots } from './query-seo'
import { caseStoryGroups, solutionStoryGroups } from './relations'
import type { StorySectionGroup } from './types'
import type { ShowcaseView } from './views'

const props = withDefaults(defineProps<ShowcaseView>(), {
  filters: () => ({}),
  indexUrl: '/indexes/cases.json',
  caseItems: () => [],
  solutionItems: () => [],
  total: 0,
  pages: 0,
  page: 1,
})

const kind = computed<'case' | 'solution'>(() => props.mode.startsWith('case') ? 'case' : 'solution')
const isDetail = computed(() => props.mode === 'case-detail' || props.mode === 'solution-detail')
const labels = computed(() => storyLabels(props.locale))
const info = computed(() => props.story ? storyInfo(props.story, props.locale) : undefined)
const root = computed(() => storyURL(props.locale, kind.value))
const rootEl = ref<HTMLElement | null>(null)
const inquiry = ref<InstanceType<typeof PortalInquiryForm> | null>(null)

// ---- 详情 ----
const galleryIds = computed(() => {
  const data = props.story?.data
  if (!data) return []
  return data.gallery?.length ? data.gallery : [data.cover]
})
const resolvedBlocks = computed(() => {
  const story = props.story
  const currentInfo = info.value
  if (!story || !currentInfo) return []
  return (story.data.blocks ?? []).map(block => ({
    ...block,
    caption: currentInfo.block(block.id).caption,
    doc: currentInfo.block(block.id).doc,
  }))
})
const storyModels = computed(() => props.story?.models ?? [])
const relatedGroups = computed<StorySectionGroup[]>(() => {
  if (props.mode === 'case-detail') return caseStoryGroups(props.relatedSolutions ?? [], props.relatedCases ?? [])
  if (props.mode === 'solution-detail') {
    return solutionStoryGroups(props.relatedSolutions ?? [], props.relatedCases ?? []).map(group =>
      group.kind === 'solution' ? { ...group, title: labels.value.relatedSolutions } : group
    )
  }
  return []
})

function name(key: string, value: string): string {
  if (key === 'type') return storyType(value, props.locale)
  if (key === 'country') return countryName(value, props.locale)
  if (key === 'industry') return activeIndustries.value.find(industry => industry.id === value)?.names[props.locale] || value
  const category = productCategory(value)
  return category ? productCategoryName(category, props.locale) : value
}

const facts = computed<[string, string][]>(() => {
  const data = props.story?.data
  if (!data) return []
  return ([
    [labels.value.category, (data.categories ?? []).map(value => name('category', value)).join(' · ')],
    [labels.value.industry, (data.industries ?? []).map(value => name('industry', value)).join(' · ')],
    [labels.value.country, countryName(data.country ?? '', props.locale)],
    [labels.value.date, data.date ?? ''],
    [labels.value.quantity, data.quantity ?? ''],
  ] as [string, string][]).filter(row => row[1])
})

// ---- 案例列表：客户端筛选/分页（读静态索引） ----
const caseQuery = reactive<Record<string, string>>({})
const indexItems = shallowRef<Story[] | null>(null)
const indexFilters = shallowRef<Record<string, string[]> | null>(null)
const indexIndustries = shallowRef<RawIndustry[] | null>(null)
const busy = ref(false)
const indexError = ref(false)
let indexRequest: Promise<void> | null = null

const activeFilters = computed(() => indexFilters.value ?? props.filters ?? {})
const activeIndustries = computed(() => indexIndustries.value ?? props.industries)
const filterQuery = computed(() => {
  const out: Record<string, string> = {}
  for (const key of ['type', 'country', 'industry', 'category', 'q'] as const) {
    const value = caseQuery[key]
    if (value) out[key] = value
  }
  return out
})
const result = computed(() => {
  if (props.mode !== 'case-index') return { items: [] as Story[], page: 1, pages: 0, total: 0 }
  if (!indexItems.value) {
    return { items: props.caseItems ?? [], page: props.page ?? 1, pages: props.pages ?? 0, total: props.total ?? 0 }
  }
  const rawPage = Number(caseQuery.page)
  const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1
  return queryCasesClient(indexItems.value, {
    type: caseQuery.type || undefined,
    country: caseQuery.country || undefined,
    industry: caseQuery.industry || undefined,
    category: caseQuery.category || undefined,
    q: caseQuery.q || undefined,
    page,
    pageSize: 12,
  })
})

function loadIndex(): Promise<void> {
  if (props.mode !== 'case-index') return Promise.resolve()
  if (indexItems.value) return Promise.resolve()
  if (indexRequest) return indexRequest
  busy.value = true
  indexRequest = fetch(props.indexUrl, { headers: { Accept: 'application/json' } })
    .then(async response => {
      if (!response.ok) throw new Error(`cases index request failed: HTTP ${response.status}`)
      const data = await response.json() as { items?: unknown; filters?: Record<string, string[]>; industries?: RawIndustry[] }
      if (!data || !Array.isArray(data.items)) throw new Error('Invalid cases index payload')
      indexItems.value = (data.items as Parameters<typeof asStory>[0][]).map(asStory)
      indexFilters.value = data.filters ?? {}
      indexIndustries.value = Array.isArray(data.industries) ? data.industries : props.industries
      indexError.value = false
    })
    .catch(() => { indexError.value = true })
    .finally(() => { busy.value = false; indexRequest = null })
  return indexRequest
}

function filterOptions(key: string): string[] {
  return activeFilters.value[key] ?? []
}
function filterName(key: string, value: string): string {
  return name(key, value)
}

function writeCaseLocation() {
  const params = new URLSearchParams()
  for (const key of ['type', 'country', 'industry', 'category', 'q', 'page']) {
    const value = caseQuery[key]
    if (value) params.set(key, value)
  }
  const search = params.toString()
  window.history.pushState(null, '', window.location.pathname + (search ? '?' + search : '') + window.location.hash)
  syncRobots()
}

async function change(key: string, value: string) {
  if (value) caseQuery[key] = value
  else delete caseQuery[key]
  if (key !== 'page') delete caseQuery.page
  writeCaseLocation()
  await loadIndex()
  if (key === 'page') {
    await nextTick()
    rootEl.value?.querySelector('.stories')?.scrollIntoView?.({ block: 'start' })
  }
}

function resetFilters() {
  for (const key of Object.keys(caseQuery)) delete caseQuery[key]
  writeCaseLocation()
  void loadIndex()
}

// ---- 方案列表：?industry= 客户端过滤（旧 query 兼容） ----
const industry = ref('')
const visibleSolutionItems = computed(() => {
  const all = props.solutionItems ?? []
  return industry.value ? all.filter(item => item.code === industry.value) : all
})
function resetIndustry() {
  industry.value = ''
  window.history.pushState(null, '', window.location.pathname + window.location.hash)
  syncRobots()
}

function syncCaseQuery() {
  const params = new URLSearchParams(window.location.search)
  for (const key of ['type', 'country', 'industry', 'category', 'q', 'page']) {
    const value = params.get(key)
    if (value) caseQuery[key] = value
    else delete caseQuery[key]
  }
}
function syncIndustry() {
  industry.value = new URLSearchParams(window.location.search).get('industry') ?? ''
}
function syncRobots() {
  applyShowcaseRobots(document, props.mode, window.location.search)
}
function onPopState() {
  if (props.mode === 'case-index') {
    syncCaseQuery()
    syncRobots()
    void loadIndex()
  } else if (props.mode === 'solution-index') {
    syncIndustry()
    syncRobots()
  }
}

onMounted(() => {
  if (props.mode === 'case-index') {
    syncCaseQuery()
    syncRobots()
    window.addEventListener('popstate', onPopState)
    void loadIndex()
  } else if (props.mode === 'solution-index') {
    syncIndustry()
    syncRobots()
    window.addEventListener('popstate', onPopState)
  }
})
onBeforeUnmount(() => {
  window.removeEventListener('popstate', onPopState)
})
</script>

<template>
  <div class="showcase" ref="rootEl">
    <header v-if="mode === 'case-index' || kind === 'solution'" class="hero">
      <img
        v-if="cover"
        :style="{ objectPosition: kind === 'case' ? 'center' : '50% 50%' }"
        :src="cover"
        :srcset="mode === 'case-index' ? '/images/case-nav/cases-hero-small.webp 1280w, /images/case-nav/cases-hero.webp 2400w' : undefined"
        alt=""
        fetchpriority="high"
      />
      <div class="wrap">
        <small>{{ kind === 'case' ? 'CUSTOMER CASES' : 'SOLUTIONS' }}</small>
        <h1>{{ title }}</h1>
        <p>{{ summary }}</p>
        <button v-if="isDetail" class="portal-btn" @click="inquiry?.open()">
          {{ labels.ask }} <StoryIcon name="arrow" />
        </button>
      </div>
    </header>
    <div class="wrap body">
      <nav>
        <a :href="homePaths[locale]">{{ labels.home }}</a> /
        <template v-if="isDetail"><a :href="root">{{ labels[kind] }}</a> / {{ title }}</template>
        <template v-else>{{ labels[kind] }}</template>
      </nav>
      <template v-if="isDetail && story && info">
        <template v-if="mode === 'case-detail'">
          <h1>{{ title }}</h1>
          <div class="project">
            <StoryGallery :story="story" :ids="galleryIds" :locale="locale" :bases="bases" />
            <aside>
              <h2>{{ labels.project }}</h2>
              <small>{{ storyType(story.data.type, locale) }}</small>
              <p>{{ summary }}</p>
              <dl>
                <template v-for="[key, value] in facts" :key="key">
                  <dt>{{ key }}</dt>
                  <dd>{{ value }}</dd>
                </template>
              </dl>
              <button class="portal-btn" @click="inquiry?.open()">
                {{ labels.similar }} <StoryIcon name="arrow" />
              </button>
            </aside>
          </div>
        </template>
        <SolutionGuide v-if="mode === 'solution-detail' && guide" :data="guide" :locale="locale" />
        <section v-for="block in resolvedBlocks" :key="block.id" class="block" :class="[block.type, block.layout, { 'case-section': kind === 'case' }]">
          <StoryGallery v-if="block.media?.length" :grid="block.type === 'gallery'" :story="story" :ids="block.media" :locale="locale" :bases="bases" />
          <div v-if="block.caption || block.doc" class="prose">
            <h2 v-if="block.caption">{{ block.caption }}</h2>
            <RichDescription v-if="block.doc" :doc="block.doc" />
          </div>
        </section>
        <section v-if="storyModels.length">
          <h2>{{ labels.products }}</h2>
          <ProductCatalogModels :models="storyModels" :locale="locale" />
        </section>
      </template>
      <template v-else-if="mode === 'solution-index'">
        <div class="intro">
          <h2>{{ labels.explore }}</h2>
          <p>{{ labels.exploreHint }}</p>
          <a v-if="industry" :href="root" @click.prevent="resetIndustry">{{ labels.reset }}</a>
        </div>
        <StoryGrid v-if="visibleSolutionItems.length" :items="visibleSolutionItems" :industries="industries" mosaic :locale="locale" :bases="bases" />
        <p v-else class="intro">
          {{ labels.empty }} · <a :href="root" @click.prevent="resetIndustry">{{ labels.reset }}</a>
        </p>
      </template>
      <template v-else-if="mode === 'case-index'">
        <div v-if="indexError" class="index-error" role="alert">
          <button type="button" class="portal-btn" @click="loadIndex()">{{ labels.retry }}</button>
        </div>
        <StoryFilters
          :locale="locale" :query="filterQuery" :total="result.total" :options="filterOptions" :name="filterName" :busy="busy"
          @change="change" @reset="resetFilters"
        />
        <CaseList v-if="result.items.length" :items="result.items" :locale="locale" :bases="bases" />
        <p v-else class="intro">
          {{ labels.empty }} · <a :href="root" @click.prevent="resetFilters">{{ labels.reset }}</a>
        </p>
        <div v-if="result.pages > 1" class="tabs pages">
          <button
            v-for="i in result.pages"
            :key="i"
            :aria-pressed="i === result.page"
            @click="change('page', String(i))"
          >
            {{ i }}
          </button>
        </div>
      </template>
    </div>
    <StorySections
      v-if="isDetail && relatedGroups.length"
      :locale="locale" :groups="relatedGroups" :industries="industries" :bases="bases"
    />
    <footer>
      <h2>{{ labels.help }}</h2>
      <button class="portal-btn" @click="inquiry?.open()">
        {{ labels.contact }} <StoryIcon name="arrow" />
      </button>
    </footer>
    <PortalInquiryForm
      ref="inquiry"
      :locale="locale"
      :subject="kind === 'solution' ? title : undefined"
      :source="mode === 'case-detail' && story ? { source_code: story.code, source_type: 'case' } : undefined"
      button-only
      dialog-only
    />
  </div>
</template>

<style scoped>
.showcase .index-error { margin-bottom: 16px; }
.showcase .intro a { color: var(--color-primary-700); font-weight: 600; }
.showcase {
  overflow-wrap: anywhere;
  color: #152e29;
}
.wrap {
  width: min(92%, 1440px);
  margin: auto;
}
.hero {
  position: relative;
  isolation: isolate;
  display: grid;
  align-items: center;
  min-height: clamp(380px, 32vw, 460px);
  color: white;
  background: #0c372c;
}
.hero img,
.hero:after {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  z-index: -2;
}
.hero:after {
  content: '';
  background: linear-gradient(100deg, #041c17ed, #0b211c48);
  z-index: -1;
}
.hero .wrap {
  padding: 60px 0;
}
.hero h1,
.hero small,
.hero p {
  color: white;
}
.hero p {
  font-size: clamp(17px, 1.5vw, 22px);
  max-width: 740px;
}
small {
  font-size: 14px;
  font-weight: 700;
  letter-spacing: 0.14em;
}
h1 {
  font-size: clamp(32px, 4vw, 60px);
  line-height: 1.15;
  margin: 18px 0 28px;
}
h2 {
  font-size: clamp(24px, 2.5vw, 36px);
  margin: 0 0 24px;
}

nav {
  color: #516b62;
}

.pages,
footer {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  flex-wrap: wrap;
  margin-top: 48px;
}
.pages button {
  background: white;
  color: inherit;
  border: 1px solid #dce5df;
  border-radius: 4px;
  font: inherit;
  min-width: 42px;
  min-height: 42px;
  cursor: pointer;
}
.pages button[aria-pressed='true'],
.pages button:hover {
  color: white;
  background: var(--color-primary-700);
}
footer {
  background: #eff4f1;
  gap: 32px;
  padding: 96px 5%;
  text-align: center;
}
footer h2 {
  margin: 0;
}
.portal-btn {
  cursor: pointer;
  border-radius: 4px;
  min-height: 48px;
  gap: 18px;
  justify-content: center;
}
.hero .portal-btn {
  margin-top: 28px;
}
.hero small:before,
aside h2:after {
  content: '';
  display: inline-block;
  width: 48px;
  height: 3px;
  background: var(--color-primary-600);
  vertical-align: middle;
  margin-right: 16px;
}
.hero small:before {
  background: #57db9d;
}
.intro {
  margin: 52px auto;
  text-align: center;
}
.intro h2 {
  font-size: clamp(28px, 3vw, 52px);
  color: #303e44;
}
.intro p {
  margin: 16px auto 0;
  color: #52615c;
  font-size: clamp(15px, 1.1vw, 19px);
}
aside h2:after {
  display: block;
  margin: 18px auto;
}
aside h2:after {
  margin-left: 0;
}
.body :deep(.stories) {
  scroll-margin-top: calc(var(--header-height) + 24px);
}
.body > h1 {
  text-align: center;
  font-size: clamp(30px, 3vw, 46px);
  margin: 50px 0;
}
.body {
  padding: 0 0 28px;
}
nav {
  border-bottom: 1px solid #dfe5e2;
  margin: 0 0 40px;
  padding: 20px 0;
  font-size: 15px;
}
.project,
.imageText {
  display: grid;
  grid-template-columns: minmax(0, 62fr) minmax(0, 38fr);
  gap: 32px;
  align-items: start;
}
aside,
.highlights,
.testimonial {
  background: #f2f6f4;
  border-radius: 5px;
  padding: clamp(22px, 3vw, 48px);
  line-height: 1.8;
}
aside small,
nav a {
  color: var(--color-primary-700);
}
dl {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 12px;
  margin: 28px 0;
}
dd {
  font-weight: bold;
  margin: 0;
  text-align: right;
}
.block {
  max-width: 1160px;
  margin: clamp(36px, 6vw, 96px) auto;
}
.imageText {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  align-items: center;
  gap: 5%;
}
.imageText.image-right > .prose {
  order: -1;
}
.case-section {
  max-width: 1240px;
  margin-block: clamp(42px, 5vw, 80px);
}
.case-section.imageText {
  gap: clamp(32px, 6vw, 100px);
}
.case-section.imageText :deep(.main) {
  background: white;
  box-shadow: 0 0 0 1px #dfe9e5;
}
.case-section .prose h2 {
  margin: 0 0 18px;
  color: #192f2c;
  font-size: clamp(23px, 2vw, 32px);
  line-height: 1.35;
  text-align: left;
}
.case-section .prose h2::before {
  content: '';
  display: block;
  width: 42px;
  height: 3px;
  margin-bottom: 20px;
  background: var(--color-primary-600);
}
.case-section .rich-description {
  color: #40534e;
  line-height: 1.95;
}
.case-section.imageText + .case-section.richText {
  border-top: 1px solid #dce8e3;
  padding-top: clamp(28px, 4vw, 56px);
}
.testimonial {
  border-left: 4px solid var(--color-primary-600);
}

aside h2 {
  font-size: clamp(22px, 2vw, 30px);
}
aside p {
  margin-top: 16px;
}
aside .portal-btn {
  width: 100%;
}
.block.richText,
.testimonial {
  max-width: 920px;
}
.highlights {
  border-top: 3px solid var(--color-primary-600);
}
.testimonial {
  font-style: italic;
}
@media (max-width: 899px) {
  .project,
  .imageText {
    grid-template-columns: minmax(0, 1fr);
    gap: 24px;
  }
  .imageText.image-right > .prose {
    order: 0;
  }
  .case-section.imageText { gap: 24px; }
  .hero {
    min-height: 250px;
  }
  .hero .wrap {
    padding: 36px 0;
  }
  .hero h1 {
    margin: 12px 0;
  }
  .hero p {
    font-size: 16px;
    line-height: 1.6;
  }
  .wrap {
    width: calc(100% - 36px);
  }
  nav {
    margin-bottom: 24px;
  }
  .body > h1,
  .intro {
    margin: 32px auto;
  }
  footer {
    padding: 56px 18px;
    gap: 20px;
    margin-top: 20px;
  }
}
</style>
