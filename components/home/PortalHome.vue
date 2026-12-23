<template>
  <SiteHero />
  <SectionEquipment />
  <SectionAbout />
  <SectionStats />
  <StorySections defer-cases />
  <SectionFeatured />
  <PortalInquiryForm :locale="locale" inline />
</template>

<script setup lang="ts">
import { usePortalLocale } from '~/composables/usePortalLocale'
import { usePortalAlternates } from '~/composables/usePortalAlternates'
import { heroAvif, portalHeroPreload, portalHeroSlides } from '~/config/portalHero'
import { heroTitleFontUrls } from '~/config/heroTitleFonts'
import { homePaths } from '~/utils/portalLocale'

const { locale, identity, homePath } = usePortalLocale()
const { site } = useSiteLinks()

useSeoMeta({
  description: () => identity.value.description,
  ogTitle: () => identity.value.name,
  ogDescription: () => identity.value.description,
  ogType: 'website',
  ogImage: site(portalHeroSlides[0].src),
  ogUrl: () => site(homePath.value),
  twitterCard: 'summary_large_image'
})

usePortalAlternates(homePaths, '/')
useHead(() => ({
  link: [
    {
      rel: 'preload', as: 'image', type: 'image/avif', href: heroAvif.src, fetchpriority: 'high',
      imagesrcset: heroAvif.srcset, imagesizes: portalHeroPreload.sizes
    },
    ...(locale.value === 'ru' ? [] : heroTitleFontUrls[locale.value]).map((href) => ({
      rel: 'preload', as: 'font', type: 'font/woff2', href, crossorigin: 'anonymous'
    } as const))
  ]
}))

// 在首帧已显示或通过锚点直达的内容不重复播放入场动画。
onMounted(() => {
  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue
      entry.target.classList.add('is-visible')
      observer.unobserve(entry.target)
    }
  })
  document.querySelectorAll('.home-section, .portal-inquiry--inline').forEach(section => {
    if (section.getBoundingClientRect().top >= innerHeight) observer.observe(section)
  })
  onUnmounted(() => observer.disconnect())
})
</script>
