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
          <div class="actions">
            <NuxtLink class="portal-btn more" :to="productPath(locale, item.id)">
              <span>{{ more[locale] }}</span>
            </NuxtLink>
          <button
            type="button"
            class="portal-btn inquiry-button"
            aria-haspopup="dialog"
            :aria-label="productContact[locale] + ': ' + productName(item)"
            @click="dialog?.openInquiry(item, $event)"
          >
            <span>{{ productContact[locale] }}</span>
            <span class="portal-btn__arrow" aria-hidden="true">→</span>
          </button>
          </div>
        </div>
      </li>
    </ul>
    <ProductInquiryDialog ref="dialog" :locale="locale" />
  </div>
</template>

<script setup lang="ts">
import { productContact } from "~/composables/usePortalLocale"
import type { PortalProduct } from '~/api/portalProducts'
import { productPath, type PortalLocale } from '~/utils/portalLocale'
import ProductInquiryDialog from './ProductInquiryDialog.vue'

const props = defineProps<{ models: PortalProduct[], locale: PortalLocale }>()

const dialog = ref<InstanceType<typeof ProductInquiryDialog>>()
function modelOf(item: PortalProduct) {
  return item.model_i18n?.[props.locale] || item.model
}

const more = { zh: '了解更多', en: 'Learn More', ru: 'Подробнее' }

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
  border-radius: 6px;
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

.model-meta { order: -1; }
.model-image img { transition: transform .2s ease; }
@media (hover: hover) and (prefers-reduced-motion: no-preference) {
  .model-image:hover img { transform: scale(1.04); }
}
@media (min-width: 600.01px) {
  .model-list { --catalog-card-min: min(100%,17rem); grid-auto-rows: 1fr; }
  .model-info .model-meta { background:transparent; color:var(--color-text-primary);font-size:clamp(20px,1.6vw,26px);font-weight:800;padding:0;line-height:1.2 }
  .model-info h3 {color:var(--color-primary-700); font-weight:550;}
  .model-card {gap:18px;padding:18px}
  .actions .portal-btn {border-radius:4px;min-height:46px}
  .actions { display: grid; width: 100%; margin-top: auto; padding-top: 8px; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 8px; }
  .actions .portal-btn { white-space: normal; overflow-wrap: anywhere; text-align: center; min-width: 0; padding: 8px 4px; font-size: 13px; line-height: 1.3; align-self: stretch; margin: 0; justify-content: center; }
  .actions .more { background: transparent; color: var(--color-primary-700); border: 1px solid var(--color-primary-600); }
  .more::before, .inquiry-button .portal-btn__arrow { display: none; }
  .actions .more:hover { background: var(--color-primary-50); }
}
@media (max-width: 600px) {
  .actions { display: contents; }
  .actions .more { display: none; }
  .model-info h3 a { position: relative; z-index: 2; }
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
