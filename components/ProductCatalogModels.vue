<template>
  <div class="catalog-models">
    <ul class="model-list catalog-card-grid">
      <li v-for="item in models" :key="item.id" class="model-card">
        <NuxtLink class="model-image" :to="productPath(locale, item.id)" :aria-label="productName(item)">
          <img :src="item.image" alt="" width="336" height="210" loading="lazy" decoding="async" />
        </NuxtLink>
        <div class="model-info">
          <h3><NuxtLink :to="productPath(locale, item.id)">{{ item.name[locale] }}</NuxtLink></h3>
          <p v-if="modelOf(item)" class="model-meta">{{ modelOf(item) }}</p>
          <p v-if="descriptionOf(item)" class="model-meta">{{ descriptionOf(item) }}</p>
          <button
            type="button"
            class="portal-btn inquiry-button"
            aria-haspopup="dialog"
            :aria-label="identity.contact + ': ' + productName(item)"
            @click="dialog?.openInquiry(item, $event)"
          >
            <span>{{ identity.contact }}</span>
            <span class="portal-btn__arrow" aria-hidden="true">→</span>
          </button>
        </div>
      </li>
    </ul>
    <ProductInquiryDialog ref="dialog" :locale="locale" />
  </div>
</template>

<script setup lang="ts">
import type { PortalProduct } from '~/api/portalProducts'
import { productPath, type PortalLocale } from '~/utils/portalLocale'
import ProductInquiryDialog from './ProductInquiryDialog.vue'

const props = defineProps<{ models: PortalProduct[], locale: PortalLocale }>()
const { identity } = usePortalLocale()
const dialog = ref<InstanceType<typeof ProductInquiryDialog>>()
function modelOf(item: PortalProduct) {
  return item.model_i18n?.[props.locale] || item.model
}

function descriptionOf(item: PortalProduct) {
  return item.description_i18n?.[props.locale] || item.description
}

function productName(item: PortalProduct) {
  return [item.name[props.locale], modelOf(item)].filter(Boolean).join(' · ')
}
</script>

<style scoped>
.catalog-models {
  margin-top: 12px;
}

.model-list {
  --catalog-card-min: clamp(11rem, 20vw, 14rem);
}

.model-card {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: auto 1fr;
  gap: 10px;
  padding: clamp(10px, 1.4vw, 16px);
  border: 1px solid var(--color-border-light);
  border-radius: 12px;
  background: var(--color-bg-card);
}

.model-info a:hover { color: var(--color-primary-600); }
.model-image {
  width: 100%;
  aspect-ratio: 16 / 10;
  max-height: 11.5rem;
  position: relative;
  overflow: hidden;
  border-radius: 6px;
  background: var(--surface-card-alt);
}

.model-image > img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: contain;
  padding: clamp(4px, 0.8vw, 10px);
  mix-blend-mode: multiply;
}

.model-info {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 6px;
  overflow-wrap: anywhere;
}

.model-info h3 {
  font-size: clamp(14px, 1.5vw, 18px);
}

.model-meta {
  width: fit-content;
  max-width: 100%;
  padding: 2px 7px;
  background: var(--color-primary-50);
  font-family: var(--font-mono);
  font-size: 12px;
  color: var(--color-primary-700);
  white-space: pre-line;
  overflow-wrap: anywhere;
}

.inquiry-button {
  max-width: 100%;
  align-self: start;
  margin-top: auto;
  padding: 6px 14px;
  font-size: var(--text-sm);
}

@media (max-width: 600px) {
  .model-list {
    --catalog-card-min: 5.25rem;
  }

  .model-card {
    position: relative;
    gap: 5px;
    padding: 2px;
    border: 0;
    background: transparent;
  }

  .model-image {
    z-index: 2;
    justify-self: center;
    width: min(100%, var(--catalog-thumbnail-size));
    aspect-ratio: 1;
    background: var(--color-primary-50);
  }

  .model-image > img {
    padding: 0;
  }

  .model-info {
    align-items: center;
    gap: 3px;
    text-align: center;
  }

  .model-info h3 {
    font-size: 13px;
  }

  .model-info .model-meta {
    padding-inline: 5px;
    font-size: 11px;
  }

  .inquiry-button {
    position: absolute;
    z-index: 1;
    inset: 0;
    width: 100%;
    margin: 0;
    padding: 0;
    background: transparent;
    border: 0;
    border-radius: inherit;
  }

  .inquiry-button::before,
  .inquiry-button > span {
    display: none;
  }
}
</style>
