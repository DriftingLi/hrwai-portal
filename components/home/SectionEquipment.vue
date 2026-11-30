<template>
  <section id="products" class="equipment-section" aria-labelledby="equipment-title">
    <div class="portal-shell">
      <header class="portal-section-heading">
        <h2 id="equipment-title">{{ identity.products }}</h2>
        <p class="equipment-count" role="status">
          {{ equipmentCount }}
        </p>
      </header>

      <div class="equipment-filters" role="group" :aria-label="labels.filter">
        <button type="button" :aria-pressed="activeGroup === 'all'" @click="activeGroup = 'all'">
          {{ labels.all }}
        </button>
        <button
          v-for="(labels, group) in equipmentGroups"
          :key="group"
          type="button"
          :aria-pressed="activeGroup === group"
          @click="activeGroup = group"
        >
          {{ labels[locale] }}
        </button>
      </div>

      <ul class="equipment-grid">
        <li v-for="item in visibleEquipment" :key="item.id" class="equipment-card">
          <img
            :src="equipmentImage(item.id)"
            :alt="[item.model, item.name[locale]].filter(Boolean).join(' ')"
            width="256"
            height="184"
            loading="lazy"
            decoding="async"
          />
          <div class="equipment-info">
            <h3>{{ item.name[locale] }}</h3>
            <p v-if="item.model" class="equipment-model">{{ item.model }}</p>
            <p v-if="item.maker" class="equipment-maker">{{ item.maker[locale === 'ru' ? 'en' : locale] }}</p>
          </div>
        </li>
      </ul>
    </div>
  </section>
</template>

<script setup lang="ts">
import { equipment, equipmentGroups, equipmentImage, type EquipmentGroup } from '~/config/equipment'
import { usePortalLocale } from '~/composables/usePortalLocale'

const { identity, locale } = usePortalLocale()
const catalogLabels = {
  zh: { all: '全部设备', filter: '按设备类别筛选' },
  en: { all: 'All equipment', filter: 'Filter by equipment category' },
  ru: { all: 'Вся техника', filter: 'Фильтр по категориям техники' }
}
const labels = computed(() => catalogLabels[locale.value])
const activeGroup = ref<EquipmentGroup | 'all'>('all')
const visibleEquipment = computed(() => equipment.filter(
  (item) => activeGroup.value === 'all' || item.group === activeGroup.value
))
const equipmentCount = computed(() => {
  const count = visibleEquipment.value.length
  if (locale.value === 'ru') return 'Моделей: ' + count
  if (locale.value === 'en') return count + (count === 1 ? ' model' : ' models')
  return '共 ' + count + ' 款设备'
})
</script>

<style scoped>
.equipment-section {
  padding: clamp(40px, 5.6vw, 82px) 0;
  background: var(--color-bg-card);
}

.equipment-count {
  color: var(--color-text-secondary);
  font-size: 14px;
}

.equipment-filters {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 22px 0 26px;
}

.equipment-filters button {
  min-height: 40px;
  padding: 7px 12px;
  border: 1px solid var(--color-border);
  background: white;
  color: var(--color-text-primary);
  font: inherit;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.equipment-filters button:hover {
  border-color: var(--color-primary-600);
}

.equipment-filters button[aria-pressed="true"] {
  border-color: var(--color-text-primary);
  background: var(--color-text-primary);
  color: white;
}

.equipment-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
  list-style: none;
}

.equipment-card {
  border: 1px solid var(--color-border);
}

.equipment-card img {
  width: 100%;
  height: auto;
  aspect-ratio: 1.47;
  display: block;
  padding: 8px;
  object-fit: contain;
}

.equipment-info {
  padding: 13px 14px 14px;
  border-top: 1px solid var(--color-border-light);
}

.equipment-info h3 {
  font-size: clamp(14px, 1.5vw, 17px);
  overflow-wrap: anywhere;
}

.equipment-model,
.equipment-maker {
  margin-top: 5px;
  color: var(--color-text-secondary);
  font-size: 12px;
  overflow-wrap: anywhere;
}

.equipment-model {
  font-family: var(--font-mono);
  color: var(--color-primary-700);
}

@media (max-width: 920px) {
  .equipment-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 620px) {
  .equipment-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 9px;
  }

  .equipment-info {
    padding: 10px;
  }
}
</style>
