<template>
  <article class="portal-shell product-page">
    <button type="button" class="back" @click="goBack">
      <span aria-hidden="true">←</span> {{ copy.back }}
    </button>
    <div class="overview">
      <div class="gallery">
        <button class="hero-photo" type="button" :aria-label="copy.zoom" @click="zoom"
          @touchstart.passive="startSwipe" @touchend.passive="endSwipe">
          <img v-if="current" :src="current" :alt="title" fetchpriority="high" @error="failed.add(current)" />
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
        <p v-if="model" class="portal-eyebrow">{{ model }}</p>
        <h1>{{ name }}</h1>
        <p v-if="description">{{ description }}</p>
        <button type="button" class="portal-btn" aria-haspopup="dialog" @click="contact">{{ identity.contact }} →</button>
      </div>
    </div>
    <section v-if="details.length" class="details">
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
      <button type="button" class="portal-btn" aria-haspopup="dialog" @click="contact">{{ identity.contact }} →</button>
    </div>
    <ProductImageViewer ref="viewer" :locale="locale" />
    <ProductInquiryDialog ref="inquiry" :locale="locale" />
  </article>
</template>

<script setup lang="ts">
import { usePortalProducts } from '~/api/portalProducts'
import { productPath } from '~/utils/portalLocale'
import ProductInquiryDialog from './ProductInquiryDialog.vue'
import ProductImageViewer from './ProductImageViewer.vue'

const { locale, identity, catalogPath } = usePortalLocale()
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
usePortalAlternates(paths, paths.en)
useSeoMeta({
  title, description: description || title, ogTitle: title, ogDescription: description || title,
  ogUrl: new URL(site(paths[locale.value]), origin).href,
  ogImage: new URL(product.image, new URL(site('/'), origin)).href,
  twitterCard: 'summary_large_image'
})
</script>

<style scoped>
.product-page { padding-block: clamp(24px, 4vw, 64px); overflow-wrap: anywhere; }
.back { display: inline-flex; align-items: center; gap: 8px; padding: 6px 0; border: 0; background: none; color: var(--color-text-secondary); font: inherit; font-size: var(--text-sm); cursor: pointer; margin-bottom: 32px; }
.back:hover { color: var(--color-primary-600); }
.back:focus-visible { outline: 2px solid var(--color-primary-600); outline-offset: 4px; border-radius: 4px; }
.thumbs { display: flex; flex-wrap: wrap; gap: 10px; }
.overview { display: grid; grid-template-columns: 55fr 45fr; align-items: center; gap: 6%; }
.gallery, .summary { min-width: 0; }
.gallery button { background: var(--surface-card-alt); border: 0; border-radius: 12px; cursor: pointer; }
.gallery .hero-photo { position: relative; display: grid; place-items: center; width: 100%; aspect-ratio: 4 / 3; cursor: zoom-in; }
.hero-photo svg { position: absolute; right: 16px; bottom: 16px; color: var(--color-primary-700); }
.gallery img { width: 100%; height: 100%; object-fit: contain; }
.hero-photo img { position: absolute; inset: 0; padding: 4%; }
.thumbs { margin-top: 14px; }
.thumbs button { width: min(26%, 104px); aspect-ratio: 4 / 3; padding: 5px; border: 2px solid transparent; }
.thumbs button[aria-pressed="true"] { border-color: var(--color-primary-600); }
.summary { display: grid; justify-items: start; gap: 22px; }
.summary h1 { font-size: clamp(28px, 3.6vw, 54px); line-height: 1.15; }
.summary p { white-space: pre-line; line-height: 1.7; }
.details { margin: 56px auto 0; max-width: 1040px; }
.details h2 { margin-bottom: 24px; padding-top: 28px; border-top: 1px solid var(--color-border); }
.detail-photo { display: block; width: 100%; padding: 0; border: 0; background: none; cursor: zoom-in; }
.detail-photo:focus-visible { outline: 2px solid var(--color-primary-600); outline-offset: 4px; border-radius: 8px; }
.details img { display: block; width: 100%; height: auto; }
.details p { padding: 20px; text-align: center; background: var(--surface-card-alt); }
.bottom-contact { text-align: center; margin-top: 36px; }
.mobile-only { display: none; }
@media (max-width: 760px) {
  .overview { grid-template-columns: minmax(0, 1fr); gap: 24px; }
  .summary .portal-btn { display: none; }
  .bottom-contact {
    display: block;
    position: fixed;
    inset: auto 0 0;
    z-index: var(--z-fixed);
    padding: 8px 64px max(8px, env(safe-area-inset-bottom));
    background: white;
    box-shadow: 0 -4px 20px #0001;
  }
  .bottom-contact button { width: 100%; }
  .product-page { padding-bottom: 88px; }
}
</style>
