<template>
  <!-- 内页询盘弹窗宿主：#90 的 PortalInquiryForm 合并后自动接管；本分支单独构建时为空。 -->
  <DialogForm v-if="DialogForm" :locale="locale" button-only dialog-only />
</template>

<script setup lang="ts">
import { defineAsyncComponent } from 'vue'
import type { PortalLocale } from '../../i18n/locale'

defineProps<{ locale: PortalLocale }>()
const modules = import.meta.glob('../inquiry/PortalInquiryForm.vue')
const loader = modules['../inquiry/PortalInquiryForm.vue'] as (() => Promise<unknown>) | undefined
const DialogForm = loader ? defineAsyncComponent(loader as () => Promise<any>) : null
</script>