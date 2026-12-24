<template>
  <nav class="news-tabs" aria-label="资讯分类">
    <a href="/news" :aria-current="activeKey === 'all' ? 'page' : undefined">全部</a>
    <a
      v-for="key in featuredCategoryKeys"
      :key="key"
      :href="'/news/' + key"
      :aria-current="activeKey === key ? 'page' : undefined"
    >{{ categoryLabel(key) }}</a>
  </nav>
</template>

<script setup lang="ts">
// 中文资讯分类页签（静态路由链接；英/俄只有资讯首页，不渲染本组件）。
import { categoryLabel, featuredCategoryKeys } from '../../content/featured'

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