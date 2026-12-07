<template>
  <div class="content-detail-page" :class="{ 'reading-dark': darkReading }">
    <!-- 阅读进度条 -->
    <div class="reading-progress" aria-hidden="true">
      <div class="reading-progress-bar" :style="{ transform: `scaleX(${progress})` }"></div>
    </div>
    <div class="container">
      <template v-if="detail && onCanonicalPath">
        <!-- 文章头部 -->
        <header class="article-header">
          <div class="article-header-tools">
            <span v-if="articleCategory" class="article-tag">{{ articleCategory }}</span>
            <button type="button" class="reading-theme-button" :aria-pressed="darkReading" @click="toggleReadingTheme">
              <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
                <path d="M20.9 13.4A9 9 0 0 1 10.6 3.1a9 9 0 1 0 10.3 10.3Z" />
              </svg>
              {{ copy.darkReading }}
            </button>
          </div>
          <h1 class="article-title">{{ detail.title }}</h1>
          <div class="article-meta">
            <span v-if="detail.source" class="meta-item">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
                <polyline points="22,6 12,13 2,6"/>
              </svg>
              {{ copy.source }} {{ detail.source }}
            </span>
            <span v-if="detail.published_at" class="meta-item">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="12" cy="12" r="10"/>
                <polyline points="12 6 12 12 16 14"/>
              </svg>
              {{ formatDate(detail.published_at) }}
            </span>
            <span class="meta-item">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                <circle cx="12" cy="12" r="3"/>
              </svg>
              {{ copy.views(displayedViewCount) }}
            </span>
          </div>
        </header>

        <!-- 主体网格 -->
        <div class="article-layout">
          <article class="article-main">
            <!-- 移动端折叠目录（<1024px 显示） -->
            <ArticleToc :items="toc" variant="mobile" />
            <!--
              正文按形态分叉（2026-11）：markdown 走服务端渲染的 .markdown-body；
              docx 走 docx-preview 直接渲染原始 Word —— 它必须在浏览器里跑（只认 DOM），
              故套 ClientOnly：SSR 期出的是加载骨架，正文体积不进首屏 HTML。
            -->
            <ClientOnly v-if="isDocx">
              <DocxDocument :src="resolveFileUrl(detail.docx_url)" @toc="docxToc = $event" />
              <template #fallback>
                <div class="docx-fallback" aria-hidden="true" />
              </template>
            </ClientOnly>
            <div v-else class="markdown-body" v-html="renderedContent"></div>

            <!-- 分享 -->
            <div class="article-share">
              <button class="share-btn" :class="{ copied }" @click="copyLink">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path v-if="!copied" d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
                  <polyline v-if="!copied" points="16 6 12 2 8 6" />
                  <line v-if="!copied" x1="12" y1="2" x2="12" y2="15" />
                  <polyline v-else points="20 6 9 17 4 12" />
                </svg>
                {{ copied ? copy.copied : copy.copyLink }}
              </button>
            </div>

            <!-- 上一篇 / 下一篇 -->
            <nav class="article-nav">
              <div class="nav-item nav-prev">
                <NuxtLink v-if="detail.prev" :to="featuredArticlePath(detail.prev)" class="nav-link">
                  <span class="nav-label">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
                    {{ copy.previousArticle }}
                  </span>
                  <span class="nav-title">{{ detail.prev.title }}</span>
                </NuxtLink>
                <div v-else class="nav-empty">
                  <span class="nav-label">{{ copy.previousArticle }}</span>
                  <span class="nav-title-empty">{{ copy.noNewer }}</span>
                </div>
              </div>
              <div class="nav-item nav-next">
                <NuxtLink v-if="detail.next" :to="featuredArticlePath(detail.next)" class="nav-link">
                  <span class="nav-label">
                    {{ copy.nextArticle }}
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
                  </span>
                  <span class="nav-title">{{ detail.next.title }}</span>
                </NuxtLink>
                <div v-else class="nav-empty">
                  <span class="nav-label">{{ copy.nextArticle }}</span>
                  <span class="nav-title-empty">{{ copy.noOlder }}</span>
                </div>
              </div>
            </nav>
          </article>

          <!-- 侧边栏：目录 + 相关资讯 -->
          <aside class="article-sidebar">
            <ArticleToc :items="toc" variant="desktop" />
            <h3 class="sidebar-title">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                <polyline points="14 2 14 8 20 8"/>
                <line x1="16" y1="13" x2="8" y2="13"/>
                <line x1="16" y1="17" x2="8" y2="17"/>
                <polyline points="10 9 9 9 8 9"/>
              </svg>
              {{ copy.related }}
            </h3>
            <ul class="related-list" v-if="detail.related && detail.related.length">
              <li v-for="item in detail.related" :key="item.content_id">
                <NuxtLink :to="featuredArticlePath(item)" class="related-item">
                  <div class="related-cover-wrap" v-if="item.cover_image">
                    <img :src="resolveFileUrl(item.cover_image)" :alt="item.title" class="related-cover" loading="lazy" decoding="async" />
                  </div>
                  <div class="related-cover-wrap related-cover-placeholder" v-else>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                      <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
                      <circle cx="8.5" cy="8.5" r="1.5"/>
                      <polyline points="21 15 16 10 5 21"/>
                    </svg>
                  </div>
                  <div class="related-info">
                    <span class="related-title">{{ item.title }}</span>
                    <span class="related-date" v-if="item.published_at">{{ formatDate(item.published_at) }}</span>
                  </div>
                </NuxtLink>
              </li>
            </ul>
            <div v-else class="related-empty">{{ copy.noRelated }}</div>
          </aside>
        </div>
      </template>
    </div>
    <!-- 正文图片灯箱 -->
    <ClientOnly>
      <Lightbox />
    </ClientOnly>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, onMounted, onBeforeUnmount } from 'vue'
import { featuredArticleCategoryLabel, featuredArticlePath } from '~/api/featured'
import { equipmentImage, heroEquipmentId } from '~/config/equipment'
import { portalLogo } from '~/config/portalBrand'
import { resolveFileUrl } from '~/utils/fileUrl'
import { renderMarkdown, extractToc, type TocItem } from '~/utils/markdown'
import { formatDate } from '~/utils/formatDate'
import { seoDescription } from '~/utils/seo'
import { useSiteLinks } from '~/composables/useSiteLinks'
import { useFeaturedApi } from '~/composables/useFeaturedApi'
import { usePortalLocale } from '~/composables/usePortalLocale'
import { useNewsCopy } from '~/composables/useNewsCopy'

const route = useRoute()
const { site } = useSiteLinks()
const { identity, metadata } = usePortalLocale()
const copy = useNewsCopy()
const { getPublicDetail, incrementView } = useFeaturedApi()
const darkReading = useState('article-dark-reading', () => false)
const readingThemeStorageKey = 'portal-reading-theme'

onMounted(() => {
  try {
    darkReading.value = localStorage.getItem(readingThemeStorageKey) === 'dark'
  } catch {
    // 阅读模式仍可切换，存储不可用时仅在当前会话生效。
  }
})

function toggleReadingTheme() {
  darkReading.value = !darkReading.value
  try {
    localStorage.setItem(readingThemeStorageKey, darkReading.value ? 'dark' : 'light')
  } catch {
    // 阅读模式不依赖存储。
  }
}

const id = Number(route.params.id)
if (!/^\d+$/.test(String(route.params.id)) || !Number.isSafeInteger(id) || id < 1) {
  throw createError({ statusCode: 404, statusMessage: 'Article not found' })
}

const { data: detail, error } = await useAsyncData(
  `featured-detail-${id}`,
  () => getPublicDetail(id, true)
)

if (error.value && error.value.statusCode !== 404) {
  throw createError({ statusCode: 502, statusMessage: 'News service unavailable' })
}
if (!detail.value) {
  throw createError({ statusCode: 404, statusMessage: 'Article not found' })
}

const canonicalPath = featuredArticlePath({ ...detail.value, content_id: id })
const onCanonicalPath = computed(() => route.path.replace(/\/$/, '') === canonicalPath)
if (!onCanonicalPath.value) {
  await navigateTo({ path: canonicalPath, query: route.query, hash: route.hash }, { redirectCode: 302, replace: true })
}

const articleCategory = computed(() => detail.value ? featuredArticleCategoryLabel(detail.value) : '')

// 阅读量：SSR 展示快照值；hydration 后由真实浏览器调用计数端点累加
const displayedViewCount = ref(detail.value?.view_count ?? 0)
onMounted(async () => {
  if (!onCanonicalPath.value) return
  try {
    const res = await incrementView(id)
    displayedViewCount.value = res.view_count
  } catch {
    // 计数失败不阻断阅读
  }
})

const renderedContent = computed(() => renderMarkdown(detail.value?.content ?? ''))

/** 正文是否为导入的原始 Word（2026-11）：是则换 docx-preview 渲染，不看 content */
const isDocx = computed(() => detail.value?.content_type === 'docx' && Boolean(detail.value?.docx_url))

const docxToc = ref<TocItem[]>([])
const toc = computed(() => isDocx.value ? docxToc.value : extractToc(renderedContent.value))

// ===== 阅读进度条（scroll → 文章区域滚动比例） =====
const progress = ref(0)
let articleEl: HTMLElement | null = null
function onScroll() {
  if (!articleEl) articleEl = document.querySelector('.article-layout')
  if (!articleEl) return
  const rect = articleEl.getBoundingClientRect()
  const total = rect.height - window.innerHeight
  if (total <= 0) {
    progress.value = 1
    return
  }
  progress.value = Math.min(Math.max(-rect.top / total, 0), 1)
}

// ===== 复制链接分享 =====
const copied = ref(false)
let copiedTimer: ReturnType<typeof setTimeout> | null = null
async function copyLink() {
  try {
    await navigator.clipboard.writeText(window.location.href)
    copied.value = true
    if (copiedTimer) clearTimeout(copiedTimer)
    copiedTimer = setTimeout(() => {
      copied.value = false
    }, 2000)
  } catch {
    // 剪贴板不可用（如非安全上下文）时回退选中提示
    copied.value = false
  }
}

onMounted(() => {
  window.addEventListener('scroll', onScroll, { passive: true })
  onScroll()
})
onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScroll)
  if (copiedTimer) clearTimeout(copiedTimer)
})

// ===== 文章级 SEO（标题/描述/OG/Article 结构化数据/canonical）=====
const articleTitle = computed(() => detail.value?.title ?? '')
// 摘要规整为 SEO 描述：折叠换行、按码点截断（搜索引擎摘要只展示前 ~160 字）
const articleSummary = computed(() => seoDescription(detail.value?.summary))
const articleImage = computed(() => {
  const image = resolveFileUrl(detail.value?.cover_image) || equipmentImage(heroEquipmentId)
  return /^https?:\/\//i.test(image) ? image : site(image)
})
const articlePublished = computed(() => detail.value?.published_at || detail.value?.created_at || '')

useSeoMeta({
  title: articleTitle,
  description: articleSummary,
  ogTitle: articleTitle,
  ogDescription: articleSummary,
  ogType: 'article',
  ogImage: articleImage,
  ogUrl: site(canonicalPath),
  twitterCard: 'summary_large_image',
  twitterTitle: articleTitle
})

useHead({
  link: [
    { rel: 'canonical', href: site(canonicalPath) }
  ],
  script: computed(() =>
    detail.value
      ? [
          {
            children: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'Article',
              headline: detail.value.title,
              description: articleSummary.value,
              image: articleImage.value,
              datePublished: articlePublished.value,
              inLanguage: metadata.value.language,
              author: { '@type': 'Organization', name: identity.value.company },
              publisher: {
                '@type': 'Organization',
                name: identity.value.company,
                logo: site(portalLogo)
              }
            }),
            type: 'application/ld+json'
          } as any
        ]
      : []
  )
})
</script>

<style scoped>
.content-detail-page {
  padding: clamp(40px, 6vw, 84px) 0;
  background: var(--color-bg-page, #f8fafc);
  min-height: 100vh;
  min-height: 100dvh;
}

.content-detail-page.reading-dark {
  color-scheme: dark;
  --color-bg-page: #171817;
  --color-bg-card: #242523;
  --surface-card-alt: #2e302c;
  --color-text-primary: #f0eee8;
  --color-text-secondary: #d5d1c7;
  --color-text-tertiary: #b9b5ab;
  --color-border: #55574f;
  --color-border-light: #41433d;
  --color-primary-400: #f3b280;
  --color-primary-500: #eea66e;
  --color-primary-600: #f6ba8d;
  --color-success: #71d7a2;
  color: var(--color-text-primary);
}

.content-detail-page .container {
  max-width: 1440px;
  margin: 0 auto;
  padding-inline: clamp(12px, 2vw, 32px);
}

/* 文章头部 */
.article-header {
  background: var(--color-bg-card);
  border-radius: var(--radius-lg, 12px);
  padding: 40px 48px;
  margin-bottom: 32px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.06);
}

.article-header-tools {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px 12px;
  margin-bottom: 16px;
}

.reading-theme-button {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  min-height: 44px;
  margin-inline-start: auto;
  padding: 6px 12px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-full, 999px);
  background: var(--surface-card-alt);
  color: var(--color-text-primary);
  font: inherit;
  font-size: 13px;
  cursor: pointer;
}

.reading-theme-button svg {
  flex: none;
}

.reading-theme-button:is(:hover, [aria-pressed='true']) {
  border-color: var(--color-primary-500);
  color: var(--color-primary-600);
}

.article-tag {
  display: inline-block;
  background: var(--gradient-brand, linear-gradient(135deg, #2563eb, #7c3aed));
  color: #fff;
  font-size: 13px;
  font-weight: 600;
  padding: 6px 14px;
  border-radius: var(--radius-full, 999px);
  letter-spacing: 0.5px;
}

.article-title {
  font-family: var(--font-display, 'PingFang SC', sans-serif);
  font-size: 32px;
  font-weight: var(--font-bold, 700);
  color: var(--color-text-primary, #0f172a);
  line-height: 1.3;
  margin: 0 0 20px;
}

.article-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 24px;
  font-size: 14px;
  color: var(--color-text-tertiary, #64748b);
}

.meta-item {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

/* 主体网格 */
.article-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) clamp(240px, 21vw, 300px);
  gap: clamp(18px, 2vw, 28px);
  align-items: start;
}

.article-main {
  background: var(--color-bg-card);
  border-radius: var(--radius-lg, 12px);
  padding: clamp(24px, 3vw, 40px) clamp(14px, 2.4vw, 36px);
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.06);
  min-width: 0;
}

/* Word retains authored colors, including inline styles. Apply a reading palette
   to the rendered document and restore the original colors of embedded images. */
.reading-dark :deep(.docx-document__body) {
  color-scheme: light;
  color: #171714;
  background: #dbdadc;
  filter: invert(1) hue-rotate(180deg);
}

.reading-dark :deep(.docx-document__body img) {
  filter: hue-rotate(180deg) invert(1);
}

.article-main :deep(.markdown-body :is(h2, h3)[id]),
.article-main :deep(.docx-document [role='heading'][id]) {
  scroll-margin-top: 106px;
}

/* ===== 升级：阅读进度条 ===== */
.reading-progress {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  z-index: var(--z-fixed, 1030);
  background: transparent;
  pointer-events: none;
}
.reading-progress-bar {
  height: 100%;
  background: linear-gradient(to right, #0EA5E9, #14B8A6);
  transform-origin: left center;
  transform: scaleX(0);
}

/* ===== 升级：复制链接分享 ===== */
.article-share {
  margin-top: var(--space-8, 32px);
  display: flex;
  justify-content: flex-end;
}
.share-btn {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2, 8px);
  min-height: 38px;
  padding: 8px 18px;
  border-radius: var(--radius-full, 9999px);
  border: 1px solid var(--color-border, #e2e8f0);
  background: var(--color-bg-card);
  color: var(--color-text-secondary, #475569);
  font-size: 14px;
  font-weight: 500;
  font-family: inherit;
  cursor: pointer;
  transition: border-color var(--duration-fast, 150ms), color var(--duration-fast, 150ms);
}
.share-btn:hover {
  border-color: var(--color-primary-400, #38bdf8);
  color: var(--color-primary-600, #0284c7);
}
.share-btn.copied {
  border-color: var(--color-success, #10b981);
  color: var(--color-success, #10b981);
}

/* 上一篇/下一篇 */
.article-nav {
  display: flex;
  justify-content: space-between;
  gap: 24px;
  margin-top: 48px;
  padding-top: 32px;
  border-top: 1px solid var(--color-border-light, #e2e8f0);
}

.nav-item {
  flex: 1;
  min-width: 0;
}

.nav-next {
  text-align: right;
}

.nav-link {
  display: inline-block;
  text-decoration: none;
  color: var(--color-text-primary, #0f172a);
  max-width: 100%;
  transition: color 0.2s;
}

.nav-link:hover {
  color: var(--color-primary-500, #2563eb);
}

.nav-label {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 13px;
  color: var(--color-text-tertiary, #64748b);
  margin-bottom: 8px;
}

.nav-title {
  display: block;
  font-size: 15px;
  font-weight: 600;
  line-height: 1.5;
  overflow: hidden;
  text-overflow: ellipsis;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}

.nav-empty {
  color: var(--color-text-tertiary, #94a3b8);
}

.nav-title-empty {
  display: block;
  font-size: 14px;
  margin-top: 4px;
}

/* 侧边栏 */
/*
 * 目录与「相关资讯」之间留白：目录最后一行只有行内 padding（8px），而 .sidebar-title 的
 * margin-top 是 0 ⇒ 两个标题在这张卡里贴在一起、看着像打架。间距挂在目录一侧（:deep 触到
 * 子组件根节点），这样没有目录（正文没有 h2/h3）时不会凭空多出一段空白。
 */
.article-sidebar :deep(.toc-desktop) {
  margin-bottom: var(--space-8, 32px);
}

.article-sidebar {
  background: var(--color-bg-card);
  border-radius: var(--radius-lg, 12px);
  padding: 24px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.06);
  position: sticky;
  top: 100px;
}

/* ===== 升级：TOC 槽位显隐（移动折叠目录 / 桌面侧栏目录互斥） ===== */
@media (min-width: 1024px) {
  .article-main > details.toc-details {
    display: none;
  }
}
@media (max-width: 1023px) {
  .article-sidebar > nav.toc-desktop {
    display: none;
  }
}

.sidebar-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-family: var(--font-display, 'PingFang SC', sans-serif);
  font-size: 18px;
  font-weight: 600;
  color: var(--color-text-primary, #0f172a);
  margin: 0 0 20px;
  padding-bottom: 16px;
  border-bottom: 2px solid var(--color-primary-500, #2563eb);
}

.related-list {
  list-style: none;
  padding: 0;
  margin: 0;
}

.related-list li {
  margin-bottom: 16px;
}

.related-list li:last-child {
  margin-bottom: 0;
}

.related-item {
  display: flex;
  gap: 12px;
  text-decoration: none;
  color: inherit;
  padding: 8px;
  margin: -8px;
  border-radius: var(--radius-md, 8px);
  transition: background 0.2s;
}

.related-item:hover {
  background: var(--color-bg-page, #f8fafc);
}

.related-cover-wrap {
  width: 84px;
  height: 56px;
  border-radius: var(--radius-md, 8px);
  overflow: hidden;
  flex-shrink: 0;
  background: var(--color-bg-page, #f1f5f9);
}

.related-cover {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.related-cover-placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--color-text-tertiary, #94a3b8);
}

.related-info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 6px;
}

.related-title {
  font-size: 14px;
  font-weight: 500;
  color: var(--color-text-primary, #0f172a);
  line-height: 1.4;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  transition: color 0.2s;
}

.related-item:hover .related-title {
  color: var(--color-primary-500, #2563eb);
}

.related-date {
  font-size: 12px;
  color: var(--color-text-tertiary, #94a3b8);
}

.related-empty {
  font-size: 14px;
  color: var(--color-text-tertiary, #94a3b8);
  text-align: center;
  padding: 32px 0;
}

/* 响应式 */
@media (max-width: 1024px) {
  .article-header,
  .article-main {
    padding: 32px 28px;
  }
  .article-title {
    font-size: 26px;
  }
}

@media (max-width: 1023px) {
  .article-layout {
    grid-template-columns: minmax(0, 1fr);
  }

  .article-sidebar {
    position: static;
    order: 2;
  }

  .article-main {
    order: 1;
    padding: 24px clamp(14px, 2.4vw, 24px);
  }
}

@media (max-width: 768px) {
  .content-detail-page {
    padding: 90px 0 60px;
  }

  .article-header {
    padding: 24px 20px;
    margin-bottom: 20px;
  }

  .article-title {
    font-size: 22px;
  }

  .article-meta {
    gap: 16px;
    font-size: 13px;
  }

  .article-nav {
    flex-direction: column;
    gap: 16px;
  }

  .nav-next {
    text-align: left;
  }
}

/* docx 正文档位（2026-11）：ClientOnly 的 SSR 占位，与正文区同高避免布局跳动 */
.docx-fallback {
  min-height: 480px;
  border-radius: 8px;
  background-color: #f5f7fa;
}

.reading-dark .docx-fallback,
.reading-dark :deep(.docx-skeleton__block) {
  background-color: var(--surface-card-alt);
}
</style>
