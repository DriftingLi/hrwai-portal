<script setup lang="ts">
const paths = {
  arrow: 'M3 12h17m-7-7 7 7-7 7',
  search: 'M17 17l5 5M19 11a8 8 0 1 1-16 0 8 8 0 1 1 16 0',
  play: 'M7 4v16l13-8z',
  pin: 'M20 10q0 5-8 12-8-7-8-12a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  filter: 'M3 5h18l-7 8v6l-4 2v-8z',
  industry: 'M2 21V9l7 4V9l7 4 1-10h4l1 18zM6 17h1m4 0h1m4 0h1',
}
defineProps<{ name: keyof typeof paths }>()
</script>
<template>
  <svg
    width="1.2em"
    height="1.2em"
    viewBox="0 0 24 24"
    :fill="name === 'play' ? 'currentColor' : 'none'"
    stroke="currentColor"
    stroke-width="1.7"
    stroke-linejoin="round"
    stroke-linecap="round"
    aria-hidden="true"
  >
    <path :d="paths[name]" />
  </svg>
</template>
