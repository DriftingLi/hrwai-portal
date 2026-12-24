export const equipmentCategories = {
  'drill-rigs': { cover: 'zgyx-420ta-1', label: { zh: '钻机', en: 'Drill Rigs', ru: 'Буровые установки' } },
  'excavators': { cover: 'sy75c', label: { zh: '挖掘机', en: 'Excavators', ru: 'Экскаваторы' } },
  'loaders': { cover: 'sw955k-s', label: { zh: '装载机', en: 'Wheel Loaders', ru: 'Колёсные погрузчики' } },
  'bulldozers': { cover: 'sd17t-g', label: { zh: '推土机', en: 'Bulldozers', ru: 'Бульдозеры' } },
  'motor-graders': { cover: '717gf', label: { zh: '平地机', en: 'Motor Graders', ru: 'Автогрейдеры' } },
  'road-rollers': { cover: null, label: { zh: '压路机', en: 'Road Rollers', ru: 'Дорожные катки' } },
  'pavers': { cover: null, label: { zh: '摊铺机', en: 'Pavers', ru: 'Асфальтоукладчики' } },
  'cold-planers': { cover: null, label: { zh: '铣刨机', en: 'Cold Planers', ru: 'Дорожные фрезы' } },
  'mixing-plants': { cover: null, label: { zh: '拌合站', en: 'Mixing Plants', ru: 'Смесительные установки' } },
  'mining-trucks': { cover: 'nte240', label: { zh: '矿用自卸车', en: 'Mining Trucks', ru: 'Карьерные самосвалы' } },
  'specialty-trucks': { cover: 'clw5251gsscdp', label: { zh: '专用车辆', en: 'Specialty Trucks', ru: 'Спецавтомобили' } },
  'crushing-screening': { cover: 'jc-jaw-crusher', label: { zh: '破碎筛分设备', en: 'Crushing & Screening', ru: 'Дробление и грохочение' } },
  'feeding-conveying': { cover: 'dt-belt-conveyor', label: { zh: '给料输送设备', en: 'Feeding & Conveying', ru: 'Питатели и конвейеры' } },
  'mineral-processing': { cover: 'kyf-flotation-cell', label: { zh: '选矿设备', en: 'Mineral Processing', ru: 'Обогатительное оборудование' } },
  'dewatering-drying': { cover: 'filter-press', label: { zh: '脱水干燥设备', en: 'Dewatering & Drying', ru: 'Обезвоживание и сушка' } },
  'power-air': { cover: 'weichai-generator', label: { zh: '动力与气源设备', en: 'Power & Compressed Air', ru: 'Энергоснабжение и сжатый воздух' } },
  'mining-pumps': { cover: 'multistage-mine-pump', label: { zh: '矿用泵', en: 'Mining Pumps', ru: 'Шахтные насосы' } },
  'large-forklifts': { cover: null, label: { zh: '大型叉车', en: 'Large Forklifts', ru: 'Крупногабаритные вилочные погрузчики' } },
  'small-forklifts': { cover: null, label: { zh: '小型叉车', en: 'Small Forklifts', ru: 'Компактные вилочные погрузчики' } },
  'forklift-parts': { cover: null, label: { zh: '叉车配件', en: 'Forklift Parts', ru: 'Запчасти для вилочных погрузчиков' } },
  'attachments-accessories': { cover: null, label: { zh: '属具及附件', en: 'Attachments & Accessories', ru: 'Навесное оборудование и аксессуары' } },
  'tools-consumables': { cover: null, label: { zh: '工具耗材', en: 'Tools & Consumables', ru: 'Инструменты и расходные материалы' } }
} as const

export type EquipmentCategory = keyof typeof equipmentCategories
export const equipmentCategoryKeys = Object.keys(equipmentCategories) as EquipmentCategory[]

export function isEquipmentCategory(value: string): value is EquipmentCategory {
  return Object.hasOwn(equipmentCategories, value)
}

export const heroEquipmentId = 'nte240'

export function equipmentImage(id: string) {
  return '/images/equipment/' + id + '.webp'
}
