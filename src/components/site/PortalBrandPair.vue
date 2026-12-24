<template>
  <span class="brand-pair">
    <img :src="portalFullLogo" :alt="locale === 'zh' ? '和润天下' : 'HRWAI-TECH'" width="648" height="240" />
    <img :src="equipmentBrandLogos[locale]" :alt="identity.name" width="648" height="240" />
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { portalIdentity } from '../../i18n/copy'
import type { PortalLocale } from '../../i18n/locale'
import { portalFullLogo, equipmentBrandLogos } from '../../site/brand'

const props = defineProps<{ locale: PortalLocale }>()
const identity = computed(() => portalIdentity[props.locale])
</script>

<style scoped>
/* 原图同尺寸，和润与工程车之家的可见高度分别为 163、132px。 */
.brand-pair {
  display: flex;
  align-items: center;
  width: 100%;
  position: relative;
}
.brand-pair img { display: block; width: 46%; height: auto; }
.brand-pair img + img { width: 54%; }
.brand-pair::after {
  content: "";
  position: absolute;
  left: 47%;
  height: 52%;
  width: 1px;
  background: var(--color-border);
}
.brand-pair:lang(en)::after, .brand-pair:lang(ru)::after { left: 46%; }
.brand-pair:lang(en) img + img, .brand-pair:lang(ru) img + img { transform: translateY(2%); }
</style>