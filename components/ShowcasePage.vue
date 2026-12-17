<script setup lang="ts">
import {
  storyInfo,
  storyURL,
  storyMedia,
  storyLabels,
  storyType,
  countryName,
  type Kind,
  type Stories,
} from '~/utils/showcase'
import { productCategory, productCategoryName, productCategoryTrail } from '~/config/productTaxonomy'
import { homePaths } from '~/utils/portalLocale'
const props = defineProps<{ kind: Kind }>()
const route = useRoute(),
  router = useRouter(),
  { locale } = usePortalLocale(),
  { site } = useSiteLinks()
const label = computed(() => storyLabels(locale.value))
const slug = String(route.params.slug || '')
const filterKeys = ['country', 'industry', 'category', 'type', 'q', 'page']
const query = computed(() =>
  Object.fromEntries(
    filterKeys.flatMap((k) => (typeof route.query[k] === 'string' && !slug ? [[k, route.query[k]]] : [])),
  ),
)
const { data, error } = await useFetch<{ data: Stories }>(
  '/api/portal/' + props.kind + 's' + (slug ? '/' + encodeURIComponent(slug) : ''),
  { query },
)
if (error.value || !data.value) throw createError({ statusCode: error.value?.statusCode || 503 })
const list = computed<Stories>(() => data.value?.data ?? { items: [], industries: [], total: 0, filters: {} })
const story = computed(() => (slug ? list.value.items[0] : undefined))
if (slug && !story.value) throw createError({ statusCode: 404 })
const info = computed(() => story.value && storyInfo(story.value, locale.value))
const title = computed(() => info.value?.title || label.value[props.kind])
const summary = computed(
  () => info.value?.summary || (slug ? '' : props.kind === 'case' ? label.value.record : label.value.intro),
)
const cover = computed(() => {
  const s = story.value || list.value.items[0]
  return s ? storyMedia(storyInfo(s, locale.value).media(s.data.banner || s.data.cover), 'detail.jpg') : ''
})
const root = storyURL(locale.value, props.kind)
const paths = {
  zh: storyURL('zh', props.kind, slug),
  en: storyURL('en', props.kind, slug),
  ru: storyURL('ru', props.kind, slug),
}
usePortalAlternates(paths, paths.zh)
useSeoMeta({
  title: () => info.value?.seo || title.value,
  description: () => info.value?.description || summary.value,
  ogTitle: () => title.value,
  ogImage: () => (cover.value ? site(cover.value) : undefined),
  ogUrl: site(paths[locale.value]),
  robots: () => (Object.keys(query.value).length ? 'noindex,follow' : 'index,follow'),
})
if (story.value) {
  const s = story.value
  const video = Object.entries(s.media).find(([, m]) => m.video)
  const graph: object[] = [
    { '@type': 'Article', headline: title.value, image: site(cover.value), datePublished: s.publishedAt },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        [label.value.home, homePaths[locale.value]],
        [label.value[props.kind], root],
        [title.value, paths[locale.value]],
      ].map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: site(path!) })),
    },
  ]
  if (video && summary.value)
    graph.push({
      '@type': 'VideoObject',
      name: title.value,
      description: summary.value,
      thumbnailUrl: site(storyMedia(video[0])),
      uploadDate: s.publishedAt,
      contentUrl: site(storyMedia(video[0], 'play.mp4')),
    })
  useHead({
    script: [
      {
        type: 'application/ld+json',
        textContent: JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replaceAll(
          '<',
          '\\u003c',
        ),
      },
    ],
  })
}
const inquiry = ref<{ open: () => void }>()
const filters = ref(false)
const search = ref(String(route.query.q || ''))
watch(
  () => route.query.q,
  (v) => (search.value = String(v || '')),
)
const page = computed(() => Number(route.query.page) || 1)
function change(k: string, v: string) {
  router.push({ path: root, query: { ...query.value, page: undefined, [k]: v || undefined } })
}
function options(key: string) {
  const keys = list.value.filters[key] || []
  return key === 'category'
    ? [...new Set(keys.flatMap((k) => [k, ...productCategoryTrail(k).map((c) => c.key)]))]
    : keys
}
function name(k: string, v: string) {
  if (k === 'country') return countryName(v, locale.value)
  if (k === 'industry') return list.value.industries.find((i) => i.id === v)?.names[locale.value] || v
  const c = productCategory(v)
  return c ? productCategoryName(c, locale.value) : v
}
const facts = computed(() => {
  const d = story.value?.data
  return d
    ? [
        [label.value.category, d.categories?.map((v) => name('category', v)).join(' · ')],
        [label.value.industry, d.industries?.map((v) => name('industry', v)).join(' · ')],
        [label.value.country, countryName(d.country, locale.value)],
        [label.value.date, d.date],
        [label.value.quantity, d.quantity],
      ].filter((r) => r[1])
    : []
})
</script>
<template>
  <div class="showcase">
    <header v-if="!slug || kind === 'solution'" class="hero">
      <img v-if="cover" :src="cover" alt="" fetchpriority="high" />
      <div class="wrap">
        <small>{{ kind === 'case' ? 'CUSTOMER CASES' : 'SOLUTIONS' }}</small>
        <h1>{{ title }}</h1>
        <p>{{ summary }}</p>
        <button v-if="slug" class="portal-btn" @click="inquiry?.open()">{{ label.contact }} →</button>
      </div>
    </header>
    <div class="wrap body">
      <nav v-if="slug">
        <NuxtLink :to="homePaths[locale]">{{ label.home }}</NuxtLink> /
        <NuxtLink :to="root">{{ label[kind] }}</NuxtLink> / {{ title }}
      </nav>
      <template v-if="story && info">
        <template v-if="kind === 'case'">
          <h1>{{ title }}</h1>
          <div class="project">
            <StoryGallery
              :story="story"
              :ids="story.data.gallery?.length ? story.data.gallery : [story.data.cover]"
            />
            <aside>
              <small>{{ storyType(story.data.type, locale) }}</small>
              <p>{{ summary }}</p>
              <dl>
                <template v-for="[k, v] in facts" :key="k"
                  ><dt>{{ k }}</dt>
                  <dd>{{ v }}</dd></template
                >
              </dl>
              <button class="portal-btn" @click="inquiry?.open()">{{ label.contact }} →</button>
            </aside>
          </div>
        </template>
        <div v-for="b in story.data.blocks" :key="b.id" class="block" :class="[b.type, b.layout]">
          <StoryGallery v-if="b.media?.length" :story="story" :ids="b.media" />
          <div v-if="info.block(b.id).caption || info.block(b.id).doc">
            <h2 v-if="info.block(b.id).caption">{{ info.block(b.id).caption }}</h2>
            <RichDescription v-if="info.block(b.id).doc" :doc="info.block(b.id).doc!" />
          </div>
        </div>
        <section v-if="story.models.length">
          <h2>{{ label.products }}</h2>
          <ProductCatalogModels :models="story.models" :locale="locale" />
        </section>
      </template>
      <template v-else>
        <template v-if="kind === 'case'">
          <div class="tabs">
            <button
              v-for="t in ['', ...(list.filters.type || [])]"
              :key="t"
              :aria-pressed="(query.type || '') === t"
              @click="change('type', t)"
            >
              {{ t ? storyType(t, locale) : label.all }}</button
            ><button class="toggle" @click="filters = !filters">{{ label.filter }} ▾</button>
          </div>
          <form :class="{ expanded: filters }" @submit.prevent="change('q', search)">
            <select
              v-for="k in ['category', 'industry', 'country'] as const"
              :key="k"
              :value="query[k] || ''"
              :aria-label="label[k]"
              @change="change(k, ($event.target as HTMLSelectElement).value)"
            >
              <option value="">{{ label[k] }}</option>
              <option v-for="v in options(k)" :key="v" :value="v">{{ name(k, v) }}</option>
            </select>
            <input v-model="search" :placeholder="label.q" :aria-label="label.q" /><button type="submit">
              {{ label.filter }}</button
            ><NuxtLink :to="root">{{ label.reset }}</NuxtLink>
          </form>
        </template>
        <StoryGrid v-if="list.items.length" :items="list.items" :industries="list.industries" />
        <p v-else>{{ label.empty }}</p>
        <div v-if="kind === 'case' && list.total > 12" class="tabs pages">
          <button
            v-for="i in Math.ceil(list.total / 12)"
            :key="i"
            :aria-pressed="i === page"
            @click="change('page', String(i))"
          >
            {{ i }}
          </button>
        </div>
      </template>
    </div>
    <StorySections v-if="story" :story="story" />
    <footer>
      <button class="portal-btn" @click="inquiry?.open()">{{ label.contact }} →</button>
    </footer>
    <PortalInquiryForm
      ref="inquiry"
      :locale="locale"
      :source="story ? { source_code: story.code, source_type: kind } : undefined"
      button-only
      dialog-only
    />
  </div>
</template>
<style scoped>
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
  min-height: clamp(360px, 32vw, 460px);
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
.hero h1,.hero small,.hero p {color:white}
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
.body {
  padding: 44px 0;
}
nav {
  margin: 20px 0 36px;
  color: #516b62;
}
.tabs,
form {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: center;
  margin: 0 0 26px;
}
form {
  background: #f4f7f6;
  padding: 18px;
  border-radius: 12px;
  margin-bottom: 40px;
}
form > * {
  min-width: 0;
  max-width: 100%;
}
form input,
select {
  flex: 1;
  background: white;
  border: 1px solid #dce5df;
  padding: 12px;
  border-radius: 6px;
}
button {
  cursor: pointer;
  font: inherit;
}
.tabs button,
form button {
  padding: 10px 18px;
  border: 1px solid #dce5df;
  border-radius: 30px;
  background: white;
  color: inherit;
}
.tabs button[aria-pressed='true'],
form button,
.portal-btn {
  background: var(--color-primary-600);
  color: white;
  border-color: transparent;
}
.pages,
footer {
  justify-content: center;
  margin: 40px 0;
}
footer {
  display: flex;
  padding-bottom: 48px;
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
  border-radius: 12px;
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
.image-right > div:last-child {
  order: -1;
}
.testimonial {
  border-left: 4px solid var(--color-primary-600);
}
.toggle {
  display: none;
}
@media (max-width: 899px) {
  .project,
  .imageText {
    grid-template-columns: 1fr;
    gap: 20px;
  }
  .image-right > div:last-child {
    order: 0;
  }
  .toggle {
    display: block;
  }
  form {
    display: none;
  }
  form.expanded {
    display: grid;
    grid-template-columns: 1fr;
  }
  .tabs button {
    padding: 9px 12px;
  }
}
</style>
