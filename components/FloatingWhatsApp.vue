<template>
  <a
    class="floating-whatsapp"
    :href="portalWhatsApp.href"
    target="_blank"
    rel="noopener noreferrer"
    :aria-label="label"
  >
    <svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor" aria-hidden="true" focusable="false">
      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2Zm5.82 14.01c-.24.68-1.4 1.3-1.95 1.38-.5.08-1.13.11-1.83-.11-.42-.13-.97-.31-1.67-.61-2.94-1.27-4.86-4.24-5.01-4.44-.15-.2-1.2-1.59-1.2-3.04 0-1.45.76-2.16 1.03-2.46.27-.3.59-.37.79-.37.2 0 .4 0 .57.01.18.01.43-.07.67.51.24.59.84 2.04.91 2.19.07.15.12.32.02.52-.1.2-.15.32-.3.49-.15.17-.31.38-.44.51-.15.15-.3.31-.13.61.17.3.76 1.26 1.64 2.04 1.13 1 2.08 1.31 2.38 1.46.3.15.47.13.64-.07.17-.2.74-.86.94-1.16.2-.3.4-.25.67-.15.27.1 1.73.82 2.03.97.3.15.5.22.57.34.07.13.07.72-.17 1.4Z" />
    </svg>
  </a>
</template>

<script setup lang="ts">
import { portalWhatsApp } from '~/config/portalContacts'
import { usePortalLocale } from '~/composables/usePortalLocale'

const { locale } = usePortalLocale()
const ariaCopy = {
  zh: '通过 WhatsApp 联系 Harry',
  en: 'Chat with Harry on WhatsApp',
  ru: 'Написать Гарри в WhatsApp'
}
const label = computed(() => ariaCopy[locale.value])
</script>

<style scoped>
.floating-whatsapp {
  position: fixed;
  z-index: var(--z-fixed);
  right: var(--float-offset);
  bottom: var(--float-offset);
  display: grid;
  place-items: center;
  width: var(--float-size);
  height: var(--float-size);
  border-radius: var(--radius-full);
  background: var(--color-accent-600);
  color: #fff;
  box-shadow: var(--shadow-lg);
  transition: transform var(--duration-hover) ease, background-color var(--duration-hover) ease;
}

.floating-whatsapp:hover {
  background: var(--color-accent-700);
  transform: translateY(-2px);
}

@media (prefers-reduced-motion: reduce) {
  .floating-whatsapp {
    transition: none;
  }

  .floating-whatsapp:hover {
    transform: none;
  }
}
</style>
