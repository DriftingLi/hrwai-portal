<template>
  <article class="product-page">
    <div class="overview">
      <button type="button" class="back" @click="goBack">
        <ProductArrow style="transform:rotate(180deg)"/> {{ copy.back }}
      </button>
      <div class="gallery">
        <button class="hero-photo" type="button" :aria-label="copy.zoom" @click="zoom"
          @touchstart.passive="startSwipe" @touchend.passive="endSwipe">
          <img v-if="current" :key="current" :src="current" :alt="title" fetchpriority="high" @error="failed.add(current)" />
          <span v-else>{{ copy.failed }}</span>
          <svg v-if="current" viewBox="0 0 24 24" width="30" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
            <circle cx="10" cy="10" r="7" /><path d="M15 15l6 6M6 10h8M10 6v8" />
          </svg>
        </button>
        <div v-if="photos.length > 1" class="thumbs">
          <button v-for="(image, index) in photos" :key="image" type="button" :aria-pressed="active === index"
            @click="active = index">
            <img :src="image" :alt="title + ' · ' + (index + 1)" @error="failed.add(image)" />
          </button>
        </div>
      </div>
      <div class="summary">
        <div class="product-heading">
          <h1>{{ model || name }}</h1>
          <strong v-if="model" class="product-name">{{ name }}</strong>
        </div>
        <RichDescription v-if="rich" :doc="rich" />
        <p v-else-if="description" class="plain">{{ description }}</p>
        <button type="button" class="portal-btn" aria-haspopup="dialog" @click="contact">{{ productContact[locale] }} <ProductArrow/></button>
      </div>
    </div>
    <section v-if="details.length" class="portal-shell details">
      <h2>{{ copy.details }}</h2>
      <template v-for="(image, index) in details" :key="image">
        <p v-if="failed.has(image)" role="status">{{ copy.failed }} · {{ index + 1 }}</p>
        <button v-else type="button" class="detail-photo" :aria-label="copy.zoom + ' · ' + (index + 1)"
          @click="openDetail(image)">
          <img :src="image" :alt="title + ' · ' + copy.details + ' ' + (index + 1)"
            loading="lazy" decoding="async" @error="failed.add(image)" />
        </button>
      </template>
    </section>
    <div class="bottom-contact" :class="{ 'mobile-only': !details.length }">
      <button type="button" class="portal-btn" aria-haspopup="dialog" @click="contact">{{ productContact[locale] }} <ProductArrow/></button>
    </div>
    <div class="portal-shell"><StorySections :product="code" :category="product.category" /></div>
    <ProductImageViewer ref="viewer" :locale="locale" />
    <ProductInquiryDialog ref="inquiry" :locale="locale" />
  </article>
</template>

<script setup lang="ts">
import { productContact } from "~/composables/usePortalLocale"
import { usePortalProducts } from '~/api/portalProducts'
import { productCatalogCategories, productCategory, productCategoryName, productCategoryTrail } from '~/config/productTaxonomy'
import { productCategoryHref } from '~/composables/useProductCatalog'
import { productPath } from '~/utils/portalLocale'
import RichDescription from './RichDescription.vue'
import ProductInquiryDialog from './ProductInquiryDialog.vue'
import ProductImageViewer from './ProductImageViewer.vue'

const { locale, catalogPath, homePath, identity } = usePortalLocale()
const router = useRouter()
const code = String(useRoute().params.code)
if (!/^[a-z0-9][a-z0-9_-]{0,63}$/.test(code)) throw createError({ statusCode: 404 })
const catalog = usePortalProducts()
const { data, error } = await useAsyncData('product:' + locale.value + ':' + code, () => catalog.detail(code), {
  getCachedData: (key, app) => app.isHydrating ? app.payload.data[key] : undefined
})
if (error.value || !data.value) throw createError({ statusCode: error.value?.statusCode || 404, fatal: true })
const product = data.value
const copy = {
  zh: { back: '返回', details: '产品详情', zoom: '放大产品图', failed: '图片暂时无法加载' },
  en: { back: 'Back', details: 'Product details', zoom: 'Enlarge image', failed: 'Image unavailable' },
  ru: { back: 'Назад', details: 'Описание товара', zoom: 'Увеличить фото', failed: 'Изображение недоступно' }
}[locale.value]
const name = product.name[locale.value] || product.name.zh
const model = product.model_i18n?.[locale.value] || product.model
const description = product.description_i18n?.[locale.value] || product.description
const rich = product.description_rich_i18n?.[locale.value] ||
  (locale.value !== 'zh' && product.description_i18n?.[locale.value] ? undefined : product.description_rich)
const title = [name, model].filter(Boolean).join(' · ')

const localized = product.detail_images?.[locale.value]
const details = localized?.length ? localized : product.detail_images?.common ?? []
const gallery = product.images?.length ? product.images : [product.image]
const failed = reactive(new Set<string>())
const photos = computed(() => gallery.filter(image => !failed.has(image)))
const detailPhotos = computed(() => details.filter(image => !failed.has(image)))
const active = ref(0)
watch(photos, images => { active.value = Math.max(0, Math.min(active.value, images.length - 1)) })
const current = computed(() => photos.value[active.value])
const viewer = ref<InstanceType<typeof ProductImageViewer>>()
const inquiry = ref<InstanceType<typeof ProductInquiryDialog>>()
function goBack() {
  if (window.history.state?.back) {
    router.back()
    return
  }
  void navigateTo(catalogPath.value)
}
function contact(event: MouseEvent) {
  inquiry.value?.openInquiry(product, event)
}
let start: Touch | undefined
let swiped = false
function startSwipe(event: TouchEvent) {
  start = event.touches.length === 1 ? event.touches[0] : undefined
  swiped = false
}
function endSwipe(event: TouchEvent) {
  const end = event.changedTouches[0]
  if (!start || !end || !photos.value.length) return
  const distance = start.clientX - end.clientX
  if (Math.abs(distance) < 45 || Math.abs(distance) <= Math.abs(start.clientY - end.clientY)) return
  active.value = (active.value + Math.sign(distance) + photos.value.length) % photos.value.length
  swiped = true
}
function zoom(event: MouseEvent) {
  if (current.value && (!swiped || event.detail === 0)) viewer.value?.open(photos.value, active.value)
  swiped = false
}
function openDetail(image: string) {
  const list = detailPhotos.value
  const index = list.indexOf(image)
  if (index >= 0) viewer.value?.open(list, index)
}

const { site } = useSiteLinks()
const origin = useRequestURL().origin
const paths = { zh: productPath('zh', code), en: productPath('en', code), ru: productPath('ru', code) }
const pageUrl = new URL(site(paths[locale.value]), origin).href
const imageUrl = new URL(product.image, new URL(site('/'), origin)).href
const absolute = (path: string) => new URL(path, origin).href
const category = productCategory(product.category)
const categoryTrail = category ? productCategoryTrail(category.key) : []
const categoryStart = categoryTrail.findIndex(node => productCatalogCategories.some(primary => primary.key === node.key))
const breadcrumbs = [
  { name: identity.value.name, item: absolute(site(homePath.value)) },
  { name: identity.value.products, item: absolute(site(catalogPath.value)) },
  ...(categoryStart === -1 ? [] : categoryTrail.slice(categoryStart).map(node => ({
    name: productCategoryName(node, locale.value),
    item: absolute(site(productCategoryHref(locale.value, node.key)))
  }))),
  { name: title, item: pageUrl }
]
usePortalAlternates(paths, paths.en)
useSeoMeta({
  title, description: description || title, ogTitle: title, ogDescription: description || title,
  ogUrl: pageUrl,
  ogImage: imageUrl,
  twitterCard: 'summary_large_image'
})

useHead(() => ({
  script: [
    {
      type: 'application/ld+json',
      textContent: JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'Product',
        name,
        sku: product.id,
        model: model || undefined,
        description: description || title,
        image: imageUrl,
        url: pageUrl,
        category: category ? productCategoryName(category, locale.value) : product.category
      }).replaceAll('<', '\\u003c')
    },
    {
      type: 'application/ld+json',
      textContent: JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: breadcrumbs.map((entry, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          name: entry.name,
          item: entry.item
        }))
      }).replaceAll('<', '\\u003c')
    }
  ]
}))
</script>

<style scoped>
.product-page { padding-bottom: clamp(24px, 4vw, 64px); overflow-wrap: anywhere; }
.back { position: absolute; top: 24px; left: var(--inset); display: inline-flex; align-items: center; gap: 8px; padding: 6px 0; border: 0; background: none; color: var(--color-text-secondary); font: inherit; font-size: var(--text-sm); cursor: pointer; }
.back:hover { color: var(--color-primary-600); }
.back:focus-visible { outline: 2px solid var(--color-primary-600); outline-offset: 4px; border-radius: 4px; }
.thumbs { display: flex; flex-wrap: wrap; gap: 10px; }
.overview {
  --inset: max(4vw, (100% - 1540px) / 2);
  position: relative;
  display: grid;
  grid-template-columns: 55fr 45fr;
  min-height: clamp(540px, 78svh, 840px);
  background: white;
  border-bottom: 6px solid var(--color-primary-600);
}
.gallery, .summary { min-width: 0; }
.gallery button { background: white; border: 0; border-radius: 12px; cursor: pointer; }
.gallery .hero-photo { position: relative; display: grid; place-items: center; width: 100%; aspect-ratio: 4 / 3; cursor: zoom-in; }
.hero-photo svg { position: absolute; right: 16px; bottom: 16px; color: var(--color-primary-700); }
.gallery img { width: 100%; height: 100%; object-fit: contain; }
.hero-photo img { position: absolute; inset: 0; padding: 1.5%; }
.thumbs { margin-top: 14px; }
.thumbs button { width: min(26%, 104px); aspect-ratio: 4 / 3; padding: 5px; border: 2px solid transparent; }
.thumbs button[aria-pressed="true"] { border-color: var(--color-primary-600); }
.gallery { display: flex; align-items: center; gap: 12px; padding: 78px 16px 54px max(4vw, 50vw - 770px); }
.gallery .hero-photo { min-width: 0; flex: 1; }
.thumbs { order: -1; width: 16%; max-width:128px; flex-direction: column; margin: 0; }
.thumbs button { width: 100%; border-radius: 4px; border-color: var(--color-border-light); }
@media (prefers-reduced-motion: no-preference) {
  .hero-photo img { animation: reveal .2s ease; }
}
@keyframes reveal { from { opacity: .4; } }
.summary {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: clamp(24px, 2.2vw, 40px);
  padding: clamp(68px, 6vw, 110px) max(2.5vw, 45vw - 830px) clamp(52px, 5vw, 96px) clamp(24px, 2.5vw, 48px);
  background: #f5f6f6;
  container-type: inline-size;
}
.summary > * { min-width: 0; max-width: 100%; }
.product-heading { display: flex; width: 100%; flex-wrap: wrap; align-items: baseline; gap: 8px clamp(12px, 3cqi, 24px); overflow-wrap: anywhere; }
.product-heading > * { min-width: 0; max-width: 100%; }
.summary h1 { font-size: clamp(40px, 10cqi, 68px); line-height: 1.1; font-weight: 800; letter-spacing: -.035em; }
.product-name {
  flex: 0 1 auto;
  color: var(--color-primary-700);
  font-size: clamp(19px, 4cqi, 27px);
  line-height: 1.4;
  text-wrap: balance;
}
.summary .portal-btn {margin-top:auto;border-radius:4px;min-height:46px}
.plain {font-size:clamp(16px,1.2vw,18px); white-space: pre-line; line-height: 1.8; }
.details { margin: 56px auto 0; max-width: 1040px; }
.details h2 {text-align:center;font-size:clamp(24px,2.4vw,36px); margin-bottom: 24px; }
.detail-photo { display: block; width: 100%; padding: 0; border: 0; background: none; cursor: zoom-in; }
.detail-photo:focus-visible { outline: 2px solid var(--color-primary-600); outline-offset: 4px; border-radius: 8px; }
.details img { display: block; width: 100%; height: auto; }
.details p { padding: 20px; text-align: center; background: var(--surface-card-alt); }
.bottom-contact { text-align: center; margin-top: 36px; }
.mobile-only { display: none; }
@media (max-width: 900px) {
  .overview { grid-template-columns: minmax(0, 1fr); min-height: 0; border-width: 4px; }
  .back { top: 10px; }
  .gallery { display: block; padding: 50px 16px 24px; }
  .thumbs { width: 100%; max-width:none; flex-direction: row; justify-content: center; }
  .thumbs button { width: min(24%, 94px); }
  .summary { padding: 24px; gap: 16px; }
  .summary h1 { font-size: 36px; }
  .summary .portal-btn { width: 100%; }
}
</style>
