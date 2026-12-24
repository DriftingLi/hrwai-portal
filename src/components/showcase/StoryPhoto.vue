<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'

const props = defineProps<{ src: string; label: string; retry: string }>()
const failed = ref(false)
const image = ref<HTMLImageElement>()
onMounted(() => {
  if (image.value?.complete && image.value.naturalWidth === 0) failed.value = true
})
watch(
  () => props.src,
  () => (failed.value = false),
)
</script>
<template>
  <img ref="image" v-if="!failed" :src="src" :alt="label" @error="failed = true" /><button
    v-else
    class="retry-photo"
    type="button"
    @click.prevent.stop="failed = false"
  >
    {{ retry }}
  </button>
</template>

<style scoped>
.retry-photo {
  position: absolute;
  inset: 0;
  z-index: 2;
  margin: auto;
  width: fit-content;
  height: fit-content;
  padding: 12px 20px;
  border: 1px solid #ffffff90;
  border-radius: 4px;
  color: white;
  background: #102722;
  cursor: pointer;
  scroll-margin-top: var(--header-height);
}
</style>