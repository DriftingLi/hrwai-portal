<template>
  <SiteHero />
  <SectionEquipment />
  <SectionFeatured />
  <PortalInquiryForm :locale="locale" />
</template>

<script setup lang="ts">
import { usePortalLocale } from '~/composables/usePortalLocale'
import { usePortalAlternates } from '~/composables/usePortalAlternates'
import { portalHeroImage, portalHeroSizes, portalHeroSrcset } from '~/config/portalHero'
import { heroTitleFontUrls } from '~/config/heroTitleFonts'
import { homePaths } from '~/utils/portalLocale'

const { locale, identity, homePath } = usePortalLocale()
const { site } = useSiteLinks()

useSeoMeta({
  description: () => identity.value.description,
  ogTitle: () => identity.value.name,
  ogDescription: () => identity.value.description,
  ogType: 'website',
  ogImage: site(portalHeroImage),
  ogUrl: () => site(homePath.value),
  twitterCard: 'summary_large_image'
})

usePortalAlternates(homePaths, '/')
useHead(() => ({
  link: [
    {
      rel: 'preload', as: 'image', href: portalHeroImage, fetchpriority: 'high',
      imagesrcset: portalHeroSrcset, imagesizes: portalHeroSizes
    },
    ...(locale.value === 'ru' ? [] : heroTitleFontUrls[locale.value]).map((href) => ({
      rel: 'preload', as: 'font', type: 'font/woff2', href, crossorigin: 'anonymous'
    } as const))
  ]
}))
</script>
