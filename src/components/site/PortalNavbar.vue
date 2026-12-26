<template>
  <header class="portal-header" :class="{ 'is-scrolled': scrolled }">
    <a class="skip-link" href="#main-content">{{ navCopy.skip }}</a>
    <a class="header-brand" :href="homePath">
      <PortalBrandPair :locale="locale" />
    </a>
    <nav :class="{ wide: storyMenus.length }" ref="menu" class="header-nav" :aria-label="navCopy.main" @keydown.esc="dismiss" @focusout="leaveMenu">
      <a :href="homePath" :class="{ active: onHome && !onAbout }" :aria-current="onHome && !onAbout ? 'page' : undefined">{{ navCopy.home }}</a>
      <div class="menu-group" @pointerenter="hover($event, 'catalog')" @pointerleave="leaveGroup">
        <a :href="catalogPath" :class="{ active: onProducts }" :aria-current="onProducts ? 'page' : undefined">{{ navCopy.products }}</a>
        <button ref="catalogToggle" class="chevron" :aria-label="navCopy.products" aria-controls="nav-products"
          :aria-expanded="open === 'catalog'" @click="toggle('catalog')" @keydown.down.prevent="expand('catalog')" />
        <div v-show="open === 'catalog'" id="nav-products" class="dropdown">
          <a v-for="item in categories" :key="item.key" :href="item.to" @click="open = null">{{ item.label }}</a>
        </div>
      </div>
      <a :href="buybackPaths[locale]" :class="{ active: onBuyback }" :aria-current="onBuyback ? 'page' : undefined">{{ buybackLabel[locale] }}</a>
      <a :href="homePath + '#about'" :class="{ active: onAbout }" :aria-current="onAbout ? 'location' : undefined">{{ identity.about }}</a>
      <div v-for="group in storyMenus" :key="group.key" class="menu-group" @pointerenter="hover($event, group.key)" @pointerleave="leaveGroup">
        <a :class="{ active: normalizedPath.startsWith(group.to) }" :href="group.to">{{ group.name }}</a>
        <button :id="'toggle-' + group.key" class="chevron" :aria-label="group.name" :aria-expanded="open === group.key" :aria-controls="'nav-' + group.key" @click="toggle(group.key)" @keydown.down.prevent="expand(group.key)" />
        <div v-show="open === group.key" :id="'nav-' + group.key" class="dropdown story-nav">
          <a class="story-all" :href="group.to" @click="open = null">{{ group.name }} <svg width="1.2em" height="1.2em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12h17m-7-7 7 7-7 7" /></svg></a>
          <div class="story-links"><a v-for="item in group.links" :key="item.to" :href="item.to" @focus="selectedLink = item.to" @mouseenter="selectedLink = item.to" @click="open = null">{{ item.label }}</a></div>
          <img v-if="previewImage && open === group.key" :src="previewImage" alt="" />
        </div>
      </div>
      <a v-if="hasCases" :href="casePath" :class="{ active: normalizedPath.startsWith(casePath) }">{{ storyLabelsLocalized.case }}</a>
      <a :href="archivePath" :class="{ active: onNews }">{{ navCopy.news }}</a>
      <a v-if="onHome" href="#inquiry">{{ navCopy.contact }}</a>
      <button v-else class="contact" aria-haspopup="dialog" @click="contact">{{ navCopy.contact }}</button>
      <div class="menu-group" @pointerenter="hover($event, 'languages')" @pointerleave="leaveGroup">
        <button ref="languageToggle" class="language-toggle" aria-controls="nav-languages" :aria-expanded="open === 'languages'"
          @click="toggle('languages')" @keydown.down.prevent="expand('languages')">
          <LanguageGlobe class="language-icon" />
          {{ localeMetadata[locale].name }}<span class="chevron" />
        </button>
        <div v-show="open === 'languages'" id="nav-languages" class="language-nav dropdown">
          <a v-for="item in languages" :key="item.key" :href="item.to" :lang="item.language"
            :hreflang="item.language" :aria-current="item.key === locale ? 'true' : undefined"
            @click="selectLanguage(item.key)">{{ item.name }}</a>
        </div>
      </div>
    </nav>
    <component :is="onHome ? 'a' : 'button'" class="portal-btn header-cta" :href="onHome ? '#inquiry' : undefined"
      :aria-haspopup="onHome ? undefined : 'dialog'" @click="contact">
      {{ navCopy.cta }} <span class="portal-btn__arrow" aria-hidden="true">→</span>
    </component>
    <button ref="burger" type="button" class="header-burger" :aria-label="navCopy.menu"
      :aria-expanded="drawerOpen" aria-controls="header-drawer" @click="openDrawer">
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
        <rect v-for="n in 4" :key="n" :x="n % 2 ? 2 : 14" :y="n < 3 ? 2 : 14" width="8" height="8" />
      </svg>
    </button>
    <dialog id="header-drawer" ref="drawer" class="drawer" :aria-label="navCopy.main"
      @close="drawerOpen = false" @click.self="closeDrawer">
      <div class="drawer-content">
        <button class="drawer-close" :aria-label="navCopy.close" autofocus @click="closeDrawer">×</button>
        <a :href="homePath" @click="closeDrawer">
          <PortalBrandPair :locale="locale" />
        </a>
        <nav class="mobile-links" :aria-label="navCopy.main">
          <a :href="homePath" :aria-current="onHome && !onAbout ? 'page' : undefined" @click="closeDrawer">{{ navCopy.home }}</a>
          <details>
            <summary>{{ navCopy.products }}</summary>
            <a :href="catalogPath" @click="closeDrawer">{{ identity.products }} →</a>
            <a v-for="item in categories" :key="item.key" :href="item.to" @click="closeDrawer">{{ item.label }}</a>
          </details>
          <a :href="buybackPaths[locale]" :aria-current="onBuyback ? 'page' : undefined" @click="closeDrawer">{{ buybackLabel[locale] }}</a>
          <a :href="homePath + '#about'" :aria-current="onAbout ? 'page' : undefined" @click="closeDrawer">{{ identity.about }}</a>
          <details v-for="g in storyMenus" :key="g.key"><summary>{{ g.name }}</summary><a :href="g.to" @click="closeDrawer">{{ g.name }} <svg width="1.2em" height="1.2em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12h17m-7-7 7 7-7 7" /></svg></a><a v-for="item in g.links" :key="item.to" :href="item.to" @click="closeDrawer">{{ item.label }}</a></details>
          <a v-if="hasCases" :href="casePath" @click="closeDrawer">{{ storyLabelsLocalized.case }}</a>
          <a :href="archivePath" @click="closeDrawer">{{ navCopy.news }}</a>
          <a v-if="onHome" href="#inquiry" @click="closeDrawer">{{ navCopy.contact }}</a>
          <button v-else aria-haspopup="dialog" @click="contact">{{ navCopy.contact }}</button>
          <div class="drawer-languages">
            <LanguageGlobe />
            <a v-for="item in languages" :key="item.key" :href="item.to" :lang="item.language"
              :hreflang="item.language" @click="selectLanguage(item.key)">{{ item.name }}</a>
          </div>
        </nav>
        <div class="drawer-preview">
          <p>{{ identity.description }}</p>
          <div class="thumbs">
            <a v-for="item in categories.filter(entry => entry.src)" :key="item.key" :href="item.to" @click="closeDrawer">
              <img :src="item.src" :alt="item.label" loading="lazy" width="100" height="88" />
            </a>
          </div>
        </div>
        <div class="drawer-info">
          <span>{{ navCopy.hours }}</span>
          <a :href="portalPhones[0].href">{{ locale === 'zh' ? portalPhones[0].local : portalPhones[0].international }}</a>
          <a :href="'mailto:' + portalEmail">{{ portalEmail }}</a>
          <a :href="portalWhatsApp.href" target="_blank" rel="noopener noreferrer">{{ navCopy.whatsapp }} ↗</a>
        </div>
      </div>
    </dialog>
  </header>
</template>

<script setup lang="ts">
// 公共导航（Vue island）：菜单/下拉/移动抽屉/语言切换全部在客户端完成，
// 不请求任何读接口；分类与解决方案菜单来自构建期静态配置。
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { productCategoryCover } from '../../catalog/helpers'
import { productCatalogCategories, productCategoryName } from '../../catalog/taxonomy'
import { presets } from '../../content/solution-tiles'
import { storyLabels, storyURL, type Kind } from '../../content/showcase'
import { portalIdentity } from '../../i18n/copy'
import {
  archivePaths,
  buybackPaths,
  homePaths,
  languageSwitchPath,
  localeCookie,
  localeMetadata,
  portalLocales,
  productCatalogPaths,
  productCategoryPath,
  type PortalLocale
} from '../../i18n/locale'
import LanguageGlobe from './LanguageGlobe.vue'
import PortalBrandPair from './PortalBrandPair.vue'
import { portalEmail, portalPhones, portalWhatsApp } from './contacts'

type Menu = 'catalog' | 'languages' | Kind
const props = withDefaults(defineProps<{ locale: PortalLocale; path: string; hasCases?: boolean }>(), { hasCases: true })

const navLabels = {
  zh: {
    skip: '跳至主要内容', main: '主导航', language: '站点语言', home: '首页', news: '资讯',
    products: '产品', contact: '联系我们', cta: '立即咨询', menu: '打开菜单', close: '关闭菜单', hours: '服务热线 09:00–18:00',
    whatsapp: 'WhatsApp 咨询'
  },
  en: {
    skip: 'Skip to content', main: 'Main navigation', language: 'Site language', home: 'Home', news: 'News',
    products: 'Products', contact: 'Contact', cta: 'Get in touch', menu: 'Open menu', close: 'Close menu', hours: 'Service hours 09:00–18:00 (China time)',
    whatsapp: 'Chat on WhatsApp'
  },
  ru: {
    skip: 'К основному содержанию', main: 'Основная навигация', language: 'Язык сайта', home: 'Главная', news: 'Новости',
    products: 'Продукция', contact: 'Контакты', cta: 'Оставить заявку', menu: 'Открыть меню', close: 'Закрыть меню', hours: 'Часы работы: 09:00–18:00 (UTC+8)',
    whatsapp: 'Написать в WhatsApp'
  }
} as const

const navCopy = computed(() => navLabels[props.locale])
const identity = computed(() => portalIdentity[props.locale])
const homePath = computed(() => homePaths[props.locale])
const archivePath = computed(() => archivePaths[props.locale])
const catalogPath = computed(() => productCatalogPaths[props.locale])
const normalizedPath = computed(() => props.path.replace(/\/+$/, '') || '/')
const storyLabelsLocalized = computed(() => storyLabels(props.locale))

const open = ref<Menu | null>(null)
const selectedLink = ref('')
const drawerOpen = ref(false)
const scrolled = ref(false)
const ready = ref(false)
const hash = ref('')
const query = ref('')
const menu = ref<HTMLElement>()
const catalogToggle = ref<HTMLButtonElement>()
const languageToggle = ref<HTMLButtonElement>()
const drawer = ref<HTMLDialogElement>()
const burger = ref<HTMLButtonElement>()

const buybackLabel = { zh: '二手回收', en: 'Sell equipment', ru: 'Выкуп техники' }
const onBuyback = computed(() => normalizedPath.value === buybackPaths[props.locale])
const onHome = computed(() => normalizedPath.value === '/' || normalizedPath.value === homePath.value)
const onAbout = computed(() => ready.value && onHome.value && hash.value === '#about')
const onProducts = computed(() => normalizedPath.value.includes('/product/') || normalizedPath.value === catalogPath.value || normalizedPath.value.startsWith(catalogPath.value + '/'))
const onNews = computed(() =>
  normalizedPath.value === archivePath.value ||
  normalizedPath.value.startsWith(archivePath.value + '/') ||
  normalizedPath.value.startsWith(props.locale === 'zh' ? '/content/' : homePath.value + '/content/')
)
const hasCases = computed(() => props.hasCases !== false)
const casePath = computed(() => storyURL(props.locale, 'case'))

const storyMenus = computed(() => {
  const lang = props.locale
  const labels = storyLabels(lang)
  return [{
    key: 'solution' as const, to: storyURL(lang, 'solution'), name: labels.solution,
    links: Array.from(presets, ([id, tile]) => ({ to: storyURL(lang, 'solution', id), label: tile.names[lang] }))
  }]
})

const previewImage = computed(() => {
  const group = storyMenus.value.find(entry => entry.key === open.value)
  if (!group) return ''
  const link = group.links.find(entry => entry.to === selectedLink.value) || group.links[0]
  return presets.get(link?.to.split('/').pop() || '')?.cover ?? ''
})

const categories = computed(() => productCatalogCategories.map(item => ({
  key: item.key,
  label: productCategoryName(item, props.locale),
  to: productCategoryPath(props.locale, item.key),
  src: productCategoryCover(item.key === 'mining' ? 'drill-rigs' : item.key)
})))

const languages = computed(() => {
  const params = new URLSearchParams(query.value)
  const categoryParam = params.get('category') ?? undefined
  const storyPath = /\/(cases|solutions)(\/|$)/.test(normalizedPath.value)
  return portalLocales.map(key => {
    const to = storyPath
      ? languageSwitchPath(key, normalizedPath.value, '') + query.value
      : languageSwitchPath(key, normalizedPath.value, ready.value ? hash.value : '', categoryParam)
    return { key, ...localeMetadata[key], to }
  })
})

// 鼠标刚移入时已预览菜单，第一次点击应保持展开。
let preview: Menu | null = null
function toggle(key: Menu) {
  open.value = open.value === key && preview !== key ? null : key
  preview = null
}
function hover(event: PointerEvent, key: Menu) {
  if (event.pointerType === 'mouse' && open.value !== key) {
    preview = key
    open.value = key
  }
}
function leaveGroup(event: PointerEvent) {
  preview = null
  const current = event.currentTarget as HTMLElement | null
  if (event.pointerType === 'mouse' && current && !current.contains(document.activeElement)) open.value = null
}
function leaveMenu(event: FocusEvent) {
  const target = event.target as Element | null
  const group = target?.closest?.('.menu-group')
  const related = event.relatedTarget
  if (group && (!(related instanceof Node) || !group.contains(related))) open.value = null
}
function dismiss() {
  if (!open.value) return
  preview = null
  const key = open.value
  if (key === 'case' || key === 'solution') {
    menu.value?.querySelector<HTMLElement>('#toggle-' + key)?.focus()
    open.value = null
    return
  }
  const toggleEl = key === 'catalog' ? catalogToggle.value : languageToggle.value
  open.value = null
  toggleEl?.focus()
}
async function expand(key: Menu) {
  preview = null
  open.value = key
  await nextTick()
  const id = key === 'catalog' ? '#nav-products' : '#nav-' + key
  menu.value?.querySelector<HTMLElement>(id + ' a')?.focus()
}
function openDrawer() {
  open.value = null
  const dialog = drawer.value
  if (!dialog) return
  if (typeof dialog.showModal === 'function') dialog.showModal()
  else dialog.setAttribute('open', '')
  drawerOpen.value = true
}
function closeDrawer() {
  const dialog = drawer.value
  if (dialog && dialog.hasAttribute('open')) {
    if (typeof dialog.close === 'function') dialog.close()
    else dialog.removeAttribute('open')
  }
  drawerOpen.value = false
  burger.value?.focus()
}
function contact() {
  const wasHome = onHome.value
  closeDrawer()
  open.value = null
  if (wasHome) return
  // decoupled inquiry seam：由 #90 的 PortalInquiryForm（非 inline）或产品询盘弹窗监听。
  window.dispatchEvent(new CustomEvent('portal:open-inquiry', { detail: { locale: props.locale } }))
}
function selectLanguage(key: PortalLocale) {
  const secure = window.location.protocol === 'https:' ? '; secure' : ''
  document.cookie = `${localeCookie}=${key}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax${secure}`
  open.value = null
  closeDrawer()
}
function syncLocation() {
  hash.value = window.location.hash
  query.value = window.location.search
}

watch(open, () => { selectedLink.value = '' })
watch(() => props.path, () => { open.value = null; syncLocation() })

onMounted(() => {
  ready.value = true
  syncLocation()
  const outside = (event: Event) => {
    if (event.target instanceof Node && !menu.value?.contains(event.target)) open.value = null
  }
  const onScroll = () => { scrolled.value = window.scrollY > 8 }
  onScroll()
  window.addEventListener('scroll', onScroll, { passive: true })
  document.addEventListener('pointerdown', outside)
  window.addEventListener('popstate', syncLocation)
  window.addEventListener('hashchange', syncLocation)
  onUnmounted(() => {
    window.removeEventListener('scroll', onScroll)
    document.removeEventListener('pointerdown', outside)
    window.removeEventListener('popstate', syncLocation)
    window.removeEventListener('hashchange', syncLocation)
  })
})
</script>

<style scoped>
/* 样式沿用旧 PortalNavbar（DESIGN.md §2）：吸顶、双品牌、下拉、移动抽屉、语言切换。 */
.portal-header {
  position: sticky;
  top: 0;
  z-index: var(--z-sticky);
  display: flex;
  align-items: center;
  height: var(--header-height);
  background: white;
  transition: box-shadow var(--duration-menu);
}
.is-scrolled { box-shadow: 0 5px 22px #0c221613; }
.skip-link { position: absolute; top: -200px; left: 16px; background: white; padding: 12px; }
.skip-link:focus { top: 12px; z-index: 1; }
.header-brand {
  display: flex;
  align-items: center;
  justify-content: center;
  width: clamp(310px, 29vw, 420px);
  padding-inline: 12px;
  height: 100%;
  border-right: 1px solid var(--color-border-light);
}
.drawer-content > a { display: block; width: min(310px, 100% - 40px); }
.header-nav, .menu-group, .language-toggle { display: flex; height: 100%; align-items: center; }
.header-nav {
  margin-inline: clamp(20px, 3.2vw, 60px) auto;
  gap: clamp(14px, 1.65vw, 36px);
  font-weight: 500;
  font-size: var(--text-nav);
}
button:not(.portal-btn) { font: inherit; color: inherit; background: none; border: none; cursor: pointer; }
.header-nav > a, .contact, .menu-group > a, .language-toggle {
  position: relative;
  height: 100%;
  display: flex;
  align-items: center;
  transition: color var(--duration-hover);
}
.header-nav > a::before, .contact::before, .menu-group > a::before, .language-toggle::before {
  content: "";
  position: absolute;
  inset: 0 0 auto;
  height: 3px;
  background: var(--color-primary-600);
  transform: scaleX(0);
  transition: transform var(--duration-hover);
}
.header-nav :is(.active, a:hover, button:hover, [aria-expanded=true]), .menu-group:hover > a,
.drawer a:hover, .drawer [aria-current="page"], .header-burger:hover { color: var(--color-primary-600); }
.header-nav :is(.active, a:hover, button:hover, [aria-expanded=true])::before,
.menu-group:hover > a::before { transform: scaleX(1); }
.header-nav :focus-visible { outline-offset: -2px; }
.menu-group { position: relative; }
.chevron { display: grid; place-items: center; width: 28px; height: 44px; }
.chevron::after {
  content: "";
  width: 6px;
  height: 6px;
  border: solid currentColor;
  border-width: 0 1.5px 1.5px 0;
  transform: translateY(-2px) rotate(45deg);
  transition: transform var(--duration-hover);
}
[aria-expanded=true] .chevron::after, .chevron[aria-expanded=true]::after { transform: translateY(2px) rotate(225deg); }
.dropdown {
  position: absolute;
  top: 100%;
  left: -18px;
  width: 310px;
  max-height: calc(100dvh - var(--header-height) - 16px);
  overflow-y: auto;
  background: white;
  box-shadow: 0 12px 26px #071d171a;
  animation: drop var(--duration-menu) ease-out;
}
@keyframes drop { from { opacity: 0; transform: translateY(-7px); } }
.language-nav { width: 150px; }
.dropdown a, .mobile-links > *, details a {
  display: block;
  padding: 13px 20px;
  border-bottom: 1px solid var(--color-border-light);
  font-size: 16px;
}
.dropdown a:hover, .dropdown a[aria-current=true] { background: var(--color-primary-50); }
.header-cta { min-height: 48px; }
.header-burger { display: grid; place-items: center; width: clamp(72px, 6vw, 106px); height: 100%; }
.drawer {
  position: fixed;
  inset: 0 0 0 auto;
  margin: 0;
  width: min(400px, 100vw);
  height: 100dvh;
  max-width: none;
  max-height: none;
  border: none;
  color: inherit;
  overscroll-behavior: contain;
}
.drawer[open] { animation: slide-in var(--duration-drawer) ease-out; }
.drawer::backdrop { background: #101b1766; }
@keyframes slide-in { from { transform: translateX(100%); } }
.drawer-content { padding: 32px; min-height: 100%; }
button.drawer-close { position: absolute; top: 20px; right: 16px; width: 44px; height: 44px; color: var(--color-primary-600); font-size: 32px; }
.drawer-preview p { margin: 28px 0; line-height: 1.7; }
.thumbs { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
.thumbs img { display: block; width: 100%; object-fit: cover; }
.drawer-info { display: grid; gap: 14px; margin-top: 32px; }
.drawer-info span { color: var(--color-text-secondary); font-size: 14px; }
.mobile-links { display: none; }
.mobile-links > * { padding-inline: 0; }
.mobile-links button { text-align: left; border-bottom: 1px solid var(--color-border-light); }
.mobile-links summary { cursor: pointer; }
.language-icon { margin-right: 7px; }
.drawer-languages { display: flex; align-items: center; flex-wrap: wrap; gap: 16px; }
@media (max-width: 1359px) { .header-cta { display: none; } }
@media (max-width: 1140px) { .header-nav { gap: 14px; margin-left: 16px; font-size: 16px; } }
@media (min-width: 901px) and (max-width: 980px) {
  .header-brand { width: 280px; padding-inline: 4px; }
  .header-nav { gap: 10px; }
}
@media (max-width: 900px) {
  .header-nav, .drawer-preview { display: none; }
  .mobile-links { display: grid; margin-top: 24px; }
  .drawer { width: 100%; }
  .header-brand { width: min(360px, 100% - 60px); padding-inline: 6px 0; border: none; }
  .header-burger { width: 60px; margin-left: auto; }
  .drawer-content { padding: 24px; }
}

.story-nav{white-space:normal;width:720px;left:50%;transform:translateX(-50%);animation:none;padding:28px;display:grid;grid-template-columns:1fr auto;gap:14px 24px;border-top:3px solid var(--color-primary-600)}
.story-nav .story-all{display:flex;justify-content:space-between;align-items:center;font-weight:bold;color:var(--color-primary-700);padding:12px}
.story-nav img{grid-area:1/2/3/3;width:240px;height:100%;min-height:160px;object-fit:cover;border-radius:4px}
.story-links{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-content:start}
.story-links a{padding:12px;overflow-wrap:anywhere}
.story-links a:focus-visible{background:var(--color-primary-50)}

.portal-header:has(.wide) .header-brand{width:clamp(280px,23vw,390px)}
.portal-header:has(.wide) .header-cta{white-space:nowrap}
@media(max-width:1599px){.portal-header:has(.wide) .header-cta{display:none}}
.wide{white-space:nowrap;gap:clamp(12px,1.4vw,26px);font-size:16px;margin-inline:auto}
.wide .language-toggle{gap:6px}
.wide .contact,.wide>a[href="#inquiry"]{order:2;color:var(--color-primary-700)}
@media(max-width:1399px){.header-nav.wide{display:none}.portal-header:has(.wide) .header-burger{margin-left:auto}.portal-header:has(.wide) .mobile-links{display:grid}.portal-header:has(.wide) .drawer-preview{display:none}}
</style>