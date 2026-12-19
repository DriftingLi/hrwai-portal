<template>
  <div class="portal-layout">
    <PortalNavbar />
    <span v-if="config.public.localDemo" style="position:fixed;right:8px;bottom:6px;z-index:1000;padding:4px 10px;background:#102722dd;color:white;font-size:12px;pointer-events:none">本地演示 · 非公开资料</span>
    <main id="main-content" class="portal-main" tabindex="-1">
      <NuxtPage />
    </main>
    <PortalFooter v-if="showFooter" />
  </div>
</template>

<script setup lang="ts">
import { criticalCss } from '~/config/criticalCss'
import { portalLogo } from '~/config/portalBrand'
import { useSiteLinks } from '~/composables/useSiteLinks'
import { usePortalLocale } from '~/composables/usePortalLocale'
import { isProductDetailPath } from '~/utils/portalLocale'

const config = useRuntimeConfig()
const { site } = useSiteLinks()
const { identity, metadata, homePath } = usePortalLocale()
const route = useRoute()
const showFooter = computed(() => !isProductDetailPath(route.path))

useHead(() => ({
  htmlAttrs: { lang: metadata.value.language },
  titleTemplate: (title) => title ? title + ' | ' + identity.value.name : identity.value.name,
  meta: [
    { name: 'format-detection', content: 'telephone=no' },
    ...(config.public.baiduVerification
      ? [{ name: 'baidu-site-verification', content: config.public.baiduVerification }]
      : [])
  ],
  link: [
    { rel: 'icon', type: 'image/x-icon', href: '/favicon.ico' },
    { rel: 'apple-touch-icon', sizes: '180x180', href: '/apple-touch-icon.png' }
  ],
  style: [{ key: 'critical-css', textContent: criticalCss, tagPriority: 'critical' }],
  script: config.public.siteUrl ? [{
    key: 'portal-organization',
    type: 'application/ld+json',
    textContent: JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: identity.value.company,
      alternateName: identity.value.brand,
      url: site(homePath.value),
      logo: site(portalLogo)
    })
  }] : []
}))

useSeoMeta({
  ogSiteName: () => identity.value.name,
  ogLocale: () => metadata.value.ogLocale
})

// 中文正文按需加载，首屏标题始终使用预载子集。
onMounted(() => {
  watch(() => metadata.value.language, language => {
    if (language === 'zh-CN') {
      void import('misans/lib/Normal/MiSans-Regular.min.css')
      void import('misans/lib/Normal/MiSans-Demibold.min.css')
    }
  }, { immediate: true })
})
</script>

<style scoped>
.portal-layout {
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
}

.portal-main {
  flex: 1;
}
</style>
