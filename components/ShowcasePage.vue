<script setup lang="ts">
import { solutionList } from '~/utils/staticSolutions'
import { solutionTile } from '~/config/solutionTiles'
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
import { productCategory, productCategoryName } from '~/config/productTaxonomy'
import { homePaths } from '~/utils/portalLocale'
const props = defineProps<{ kind: Kind }>()
const route = useRoute(),
  router = useRouter(),
  { locale } = usePortalLocale(),
  { site } = useSiteLinks()
const label = computed(() => storyLabels(locale.value))
const slug = String(route.params.slug || '')
const filterKeys = props.kind === 'case' ? ['page'] : ['industry']
const query = computed(() =>
  Object.fromEntries(
    filterKeys.flatMap((k) => (typeof route.query[k] === 'string' && !slug ? [[k, route.query[k]]] : [])),
  ),
)
const { data, error, refresh } = props.kind === 'solution'
  ? {
      data: computed(() => ({ data: solutionList(slug, query.value.industry) })),
      error: ref(null), refresh: () => {},
    }
  : await useFetch<{ data: Stories }>(
      '/api/portal/cases' + (slug ? '/' + encodeURIComponent(slug) : ''), { query },
    )
// 案例目录是公开入口：取数失败时保留标题、面包屑和重试入口，而不是整页替换成错误页。详情页仍需让 404/超时冒泡到 Nuxt。
const catalogue = !slug && props.kind === 'case'
if (!catalogue && (error.value || !data.value)) throw createError({ statusCode: error.value?.statusCode || 503 })
const list = shallowRef<Stories>(data.value?.data ?? { items: [], total: 0, filters: {}, industries: [] })
watch(data, (next) => {
  if (next?.data) list.value = next.data
})
const banner = ref(list.value.items.find((i) => i.data.banner) || list.value.items[0])

watch(list, (value) => {
  banner.value ??= value.items[0]
})
const story = computed(() => (slug ? list.value.items[0] : undefined))
if (slug && !story.value) throw createError({ statusCode: 404 })
const info = computed(() => story.value && storyInfo(story.value, locale.value))
const title = computed(() => info.value?.title || label.value[props.kind])
const summary = computed(
  () => info.value?.summary || (slug ? '' : props.kind === 'case' ? label.value.record : label.value.intro),
)
const cover = computed(() => {
  if (!slug && props.kind === 'case') return '/images/case-nav/cases-hero.webp'
  const s = story.value || banner.value
  if (s?.kind === 'solution') {
    const tile = solutionTile(s.data.industries)
    if (tile) return tile.cover
  }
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
    { '@type': 'Article', headline: title.value, image: site(cover.value), datePublished: s.publishedAt || undefined },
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
const page = computed(() => Number(route.query.page) || 1)
function change(k: string, v: string) {
  router.push({ path: root, query: { ...query.value, page: undefined, [k]: v || undefined } }).then(() => {
    if (k === 'page') document.querySelector('.showcase .stories')?.scrollIntoView({ block: 'start' })
  })
}
function name(k: string, v: string) {
  if (k === 'type') return storyType(v, locale.value)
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
      <img
        v-if="cover"
        :style="{
          objectPosition: kind === 'case' ? 'center' :
            '50% ' + (banner?.media?.[banner.data.banner || banner.data.cover]?.focus ?? 50) + '%',
        }"
        :src="cover"
        :srcset="kind === 'case' ? '/images/case-nav/cases-hero-small.webp 1280w, /images/case-nav/cases-hero.webp 2400w' : undefined"
        alt=""
        fetchpriority="high"
      />
      <div class="wrap">
        <small>{{ kind === 'case' ? 'CUSTOMER CASES' : 'SOLUTIONS' }}</small>
        <h1>{{ title }}</h1>
        <p>{{ summary }}</p>
        <button v-if="slug" class="portal-btn" @click="inquiry?.open()">
          {{ label.ask }} <StoryIcon name="arrow" />
        </button>
      </div>
    </header>
    <div class="wrap body">
      <nav>
        <NuxtLink :to="homePaths[locale]">{{ label.home }}</NuxtLink> /
        <template v-if="slug"
          ><NuxtLink :to="root">{{ label[kind] }}</NuxtLink> / {{ title }}</template
        ><template v-else>{{ label[kind] }}</template>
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
              <h2>{{ label.project }}</h2>
              <small>{{ storyType(story.data.type, locale) }}</small>
              <p>{{ summary }}</p>
              <dl>
                <template v-for="[k, v] in facts" :key="k"
                  ><dt>{{ k }}</dt>
                  <dd>{{ v }}</dd></template
                >
              </dl>
              <button class="portal-btn" @click="inquiry?.open()">
                {{ label.similar }} <StoryIcon name="arrow" />
              </button>
            </aside>
          </div>
        </template>
        <SolutionGuide v-if="kind === 'solution'" :key="slug" :slug="slug" :locale="locale" />
        <section v-for="b in story.data.blocks" :key="b.id" class="block" :class="[b.type, b.layout, { 'case-section': kind === 'case' }]">
          <StoryGallery v-if="b.media?.length" :grid="b.type === 'gallery'" :story="story" :ids="b.media" />
          <div v-if="info.block(b.id).caption || info.block(b.id).doc" class="prose">
            <h2 v-if="info.block(b.id).caption">{{ info.block(b.id).caption }}</h2>
            <RichDescription v-if="info.block(b.id).doc" :doc="info.block(b.id).doc!" />
          </div>
        </section>
        <section v-if="story.models?.length">
          <h2>{{ label.products }}</h2>
          <ProductCatalogModels :models="story.models" :locale="locale" />
        </section>
      </template>
      <template v-else>
        <div v-if="kind === 'solution'" class="intro">
          <h2>{{ label.explore }}</h2>
          <p>{{ label.exploreHint }}</p>
          <NuxtLink v-if="query.industry" :to="root">{{ label.reset }}</NuxtLink>
        </div>
        <div v-if="error || !data?.data" class="catalog-section" role="alert">
          {{ label.unavailable }}
          <button type="button" class="group-toggle" @click="refresh()">{{ label.retry }}</button>
        </div>
        <CaseList v-else-if="kind === 'case' && list.items.length" :items="list.items" />
        <StoryGrid v-else-if="list.items.length" :items="list.items" :industries="list.industries" mosaic />
        <p v-else class="intro">
          {{ label.empty }} · <NuxtLink :to="root">{{ label.reset }}</NuxtLink>
        </p>
        <div v-if="kind === 'case' && list.total > 12 && !error" class="tabs pages">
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
      <h2>{{ label.help }}</h2>
      <button class="portal-btn" @click="inquiry?.open()">
        {{ label.contact }} <StoryIcon name="arrow" />
      </button>
    </footer>
    <PortalInquiryForm
      ref="inquiry"
      :locale="locale"
      :subject="kind === 'solution' ? title : undefined"
      :source="story && kind === 'case' ? { source_code: story.code, source_type: kind } : undefined"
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
