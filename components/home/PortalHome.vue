<template>
  <SiteHero />
  <SectionEquipment />
  <SectionFeatured :items="featuredData?.items ?? []" :unavailable="Boolean(featuredError)" />
</template>

<script setup lang="ts">
import { englishFeaturedCategory } from '~/api/featured'
import { useFeaturedApi } from '~/composables/useFeaturedApi'
import { usePortalLocale } from '~/composables/usePortalLocale'
import { usePortalAlternates } from '~/composables/usePortalAlternates'
import { equipmentImage, heroEquipmentId } from '~/config/equipment'
import { homePaths } from '~/utils/portalLocale'

const { getPublicList } = useFeaturedApi()
const { locale, isEnglish, identity, homePath } = usePortalLocale()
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
useHead({
  link: [{ rel: 'preload', as: 'image', href: photo, fetchpriority: 'high' }]
})

const { data: featuredData, error: featuredError } = await useAsyncData(
  () => 'featured-home-' + locale.value,
  () => getPublicList({ page: 1, page_size: 6, ...(isEnglish.value ? { category: englishFeaturedCategory } : {}) })
)
</script>
