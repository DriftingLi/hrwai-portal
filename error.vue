<template>
  <main class="portal-shell error-page">
    <p class="error-code">{{ error.statusCode }}</p>
    <h1>{{ title }}</h1>
    <div class="error-actions">
      <a class="portal-text-link" :href="homePaths[locale]">{{ locale === 'en' ? 'Back to home' : '返回首页' }}</a>
      <a class="portal-text-link" :href="archivePaths[locale]">{{ locale === 'en' ? 'Browse news' : '浏览内容精选' }}</a>
    </div>
  </main>
</template>

<script setup lang="ts">
import type { NuxtError } from '#app'
import { archivePaths, homePaths, localeForPath } from '~/utils/portalLocale'

const props = defineProps<{ error: NuxtError & { url?: string } }>()
const requestUrl = useRequestURL()
const locale = computed(() => localeForPath(new URL(props.error.url || requestUrl.href, requestUrl).pathname))
const title = computed(() => {
  if (locale.value === 'en') return props.error.statusCode === 404 ? 'Page not found' : 'Service temporarily unavailable'
  return props.error.statusCode === 404 ? '页面不存在' : '服务暂时不可用'
})

useHead(() => ({ htmlAttrs: { lang: locale.value === 'en' ? 'en' : 'zh-CN' }, title: title.value }))
</script>

<style scoped>
.error-page {
  min-height: 100vh;
  padding-block: max(50px, 13vh);
}

.error-code {
  color: var(--color-primary-700);
  font-family: var(--font-mono);
  font-size: 20px;
  margin-bottom: 14px;
}

.error-page h1 {
  font-size: clamp(31px, 6vw, 64px);
  max-width: 20ch;
}

.error-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 14px 24px;
  margin-top: 24px;
}
</style>
