<template>
  <SiteHero />
  <SectionEquipment />
  <SectionFeatured />
</template>

<script setup lang="ts">
import { usePortalLocale } from '~/composables/usePortalLocale'
import { usePortalAlternates } from '~/composables/usePortalAlternates'
import { equipmentImage, heroEquipmentId } from '~/config/equipment'
import { heroTitleFontUrls } from '~/config/heroTitleFonts'
import { homePaths } from '~/utils/portalLocale'

const { locale, identity, homePath } = usePortalLocale()
const { site } = useSiteLinks()
const photo = equipmentImage(heroEquipmentId)

useSeoMeta({
  description: () => identity.value.description,
  ogTitle: () => identity.value.name,
  ogDescription: () => identity.value.description,
  ogType: 'website',
  ogImage: site(photo),
  ogUrl: () => site(homePath.value),
  twitterCard: 'summary_large_image'
})

usePortalAlternates(homePaths, '/')
useHead(() => ({
  link: [
    { rel: 'preload', as: 'image', href: photo, fetchpriority: 'high' },
    ...(locale.value === 'ru' ? [] : heroTitleFontUrls[locale.value]).map((href) => ({
      rel: 'preload', as: 'font', type: 'font/woff2', href, crossorigin: 'anonymous'
    } as const))
  ]
}))

</script>
