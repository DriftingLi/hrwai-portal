<script setup lang="ts">
const props = defineProps<{ src: string; label: string; retry: string }>()
const failed = ref(false)
watch(
  () => props.src,
  () => (failed.value = false),
)
</script>
<template>
  <img v-if="!failed" :src="src" :alt="label" @error="failed = true" /><button
    v-else
    type="button"
    @click.prevent.stop="failed = false"
  >
    {{ retry }}
  </button>
</template>
