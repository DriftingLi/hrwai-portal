<template>
  <div class="portal-layout">
    <PortalNavbar />
    <main id="main-content" class="portal-main" tabindex="-1">
      <NuxtPage />
    </main>
    <PortalFooter />
  </div>
</template>

<script setup lang="ts">
import { criticalCss } from '~/config/criticalCss'
import { siteFontsHref } from '~/config/siteFonts'
import { useSiteLinks } from '~/composables/useSiteLinks'
import { usePortalLocale } from '~/composables/usePortalLocale'

const config = useRuntimeConfig()
const { site } = useSiteLinks()
const { identity, isEnglish, homePath } = usePortalLocale()

useHead(() => ({
  htmlAttrs: { lang: isEnglish.value ? 'en' : 'zh-CN' },
  titleTemplate: (title) => title ? title + ' | ' + identity.value.name : identity.value.name,
  meta: [
    { name: 'format-detection', content: 'telephone=no' },
    ...(config.public.baiduVerification
      ? [{ name: 'baidu-site-verification', content: config.public.baiduVerification }]
      : [])
  ],
  link: [
    { rel: 'icon', type: 'image/x-icon', href: '/favicon.ico' },
    { rel: 'apple-touch-icon', sizes: '180x180', href: '/apple-touch-icon.png' },
    { rel: 'preload', as: 'style', href: siteFontsHref }
  ],
  noscript: [{ innerHTML: '<link rel="stylesheet" href="' + siteFontsHref + '">' }],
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
      logo: site('/images/HRWAIlogo.jpg')
    })
  }] : []
}))

useSeoMeta({
  ogSiteName: () => identity.value.name,
  ogLocale: () => isEnglish.value ? 'en_US' : 'zh_CN'
})

// The self-hosted fonts load after the first paint.
onMounted(() => {
  const link = document.createElement('link')
  link.rel = 'stylesheet'
  link.href = siteFontsHref
  document.head.appendChild(link)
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
