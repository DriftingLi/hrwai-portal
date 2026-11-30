<template>
  <FeaturedArchivePage :category="category" />
</template>

<script setup lang="ts">
import { featuredCategoryKeys, isHiddenFeaturedCategory } from '~/api/featured'
import { archivePaths } from '~/utils/portalLocale'

definePageMeta({
  middleware: (to) => {
    if (isHiddenFeaturedCategory(String(to.params.category ?? ''))) {
      return navigateTo(
        { path: archivePaths.zh, query: to.query, hash: to.hash },
        { redirectCode: 302 }
      )
    }
  }
})

const route = useRoute()
const category = computed(() => String(route.params.category ?? ''))

if (!featuredCategoryKeys.some((key) => key === category.value)) {
  throw createError({ statusCode: 404, statusMessage: 'News category not found' })
}
</script>
