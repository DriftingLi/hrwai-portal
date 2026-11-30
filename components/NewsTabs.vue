<template>
  <nav class="news-tabs" aria-label="资讯分类">
    <NuxtLink to="/news" :aria-current="activeKey === 'all' ? 'page' : undefined">全部</NuxtLink>
    <NuxtLink
      v-for="key in featuredCategoryKeys"
      :key="key"
      :to="'/news/' + key"
      :aria-current="activeKey === key ? 'page' : undefined"
    >{{ categoryLabel(key) }}</NuxtLink>
  </nav>
</template>

<script setup lang="ts">
import { featuredCategoryKeys, categoryLabel } from '~/api/featured'

defineProps<{ activeKey: string }>()
</script>

<style scoped>
.news-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 19px;
  margin-bottom: 20px;
  border-bottom: 1px solid var(--color-border);
}

.news-tabs a {
  min-height: 42px;
  display: inline-flex;
  align-items: center;
  font-size: 14px;
  border-bottom: 2px solid transparent;
}

.news-tabs a[aria-current] {
  color: var(--color-primary-700);
  font-weight: 700;
  border-bottom-color: currentColor;
}
</style>
