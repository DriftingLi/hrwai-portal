<template>
  <div class="photo-picker" role="group" :aria-label="label">
    <button v-for="(src, index) in images" :key="src" type="button"
      :aria-label="label + ' ' + (index + 1) + '/' + images.length"
      :aria-pressed="index === (active ?? 0)" @click="active = index">
      {{ index + 1 }}
    </button>
  </div>
</template>

<script setup lang="ts">
defineProps<{ images: string[], label: string }>()
const active = defineModel<number>()
</script>

<style scoped>
.photo-picker {
  display: flex;
  gap: 4px;
  width: fit-content;
  padding: 3px;
  border-radius: 24px;
  background: var(--color-bg-card);
  border: 1px solid var(--color-border-light);
}
button {
  width: 34px;
  height: 34px;
  border-radius: 50%;
  border: 0;
  color: var(--color-text-primary);
  background: transparent;
  font: inherit;
  cursor: pointer;
}
button[aria-pressed="true"] {
  color: var(--color-bg-card);
  background: var(--color-text-primary);
}
</style>
