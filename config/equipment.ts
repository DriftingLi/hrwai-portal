import type { PortalLocale } from '~/utils/portalLocale'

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
export interface Equipment {
  id: string
  category: EquipmentCategory
  /** 静态清单里归属的细分类；缺省时按 category 归档。 */
  subcategory?: string
  name: Record<PortalLocale, string>
  model?: string
}

export const heroEquipmentId = 'nte240'

export function equipmentImage(id: string) {
  return '/images/equipment/' + id + '.webp'
}

// Three listings per category, one machine per model.
export const equipment: Equipment[] = [
  {
    id: 'zgyx-420ta-1', category: 'drill-rigs', model: 'ZGYX 420TA-1',
    name: { zh: '分体式露天潜孔钻机', en: 'Surface DTH Drill Rig', ru: 'Станок погружного бурения для открытых работ' },
  },
  {
    id: 'zega-d345a', category: 'drill-rigs', model: 'ZEGA D345A',
    name: { zh: '整体式露天潜孔钻机', en: 'Integrated Surface DTH Drill Rig', ru: 'Самоходная буровая установка погружного бурения' },
  },
  {
    id: 'zega-d535t', category: 'drill-rigs', model: 'ZEGA D535T+',
    name: { zh: '小型一体式露天潜孔钻机', en: 'Compact Integrated DTH Drill Rig', ru: 'Компактная буровая установка погружного бурения' },
  },
  {
    id: 'zega-uj21', category: 'drill-rigs', model: 'ZEGA UJ21',
    name: { zh: '轮式掘进台车', en: 'Wheeled Drilling Jumbo', ru: 'Колёсная буровая каретка' },
  },
  {
    id: 'zega-uj33', category: 'drill-rigs', model: 'ZEGA UJ33',
    name: { zh: '三臂掘进台车', en: 'Three-boom Tunnelling Jumbo', ru: 'Трёхстреловая проходческая каретка' },
  },
  {
    id: 'zega-up45', category: 'drill-rigs', model: 'ZEGA UP45',
    name: { zh: '履带式潜孔采矿钻机', en: 'Crawler DTH Mining Drill Rig', ru: 'Гусеничная буровая установка для горных работ' },
  },
  {
    id: 'sy75c', category: 'excavators', subcategory: 'mall-c253', model: 'SY75C',
    name: { zh: '小型液压挖掘机', en: 'Compact Hydraulic Excavator', ru: 'Компактный гидравлический экскаватор' },
  },
  {
    id: 'sy215c-s', category: 'excavators', subcategory: 'mall-c255', model: 'SY215C-S',
    name: { zh: '中型液压挖掘机', en: 'Medium Hydraulic Excavator', ru: 'Средний гидравлический экскаватор' },
  },
  {
    id: 'sy305h-s', category: 'excavators', subcategory: 'mall-c258', model: 'SY305H-S',
    name: { zh: '大型矿山型挖掘机', en: 'Heavy-duty Mining Excavator', ru: 'Карьерный гидравлический экскаватор' },
  },
  {
    id: 'sy205c-s', category: 'excavators', subcategory: 'mall-c255', model: 'SY205C-S',
    name: { zh: '中型液压挖掘机', en: 'Medium Hydraulic Excavator', ru: 'Средний гидравлический экскаватор' },
  },
  {
    id: 'sy265c-s', category: 'excavators', subcategory: 'mall-c257', model: 'SY265C-S',
    name: { zh: '中大型液压挖掘机', en: 'Upper-medium Hydraulic Excavator', ru: 'Гидравлический экскаватор повышенного класса' },
  },
  {
    id: 'sy485h-s', category: 'excavators', subcategory: 'mall-c258', model: 'SY485H-S',
    name: { zh: '重型矿山挖掘机', en: 'Heavy Mining Excavator', ru: 'Тяжёлый карьерный экскаватор' },
  },
  {
    id: 'sw955k-s', category: 'loaders', subcategory: 'mall-c262', model: 'SW955K-S',
    name: { zh: '轮式装载机', en: 'Wheel Loader', ru: 'Колёсный погрузчик' },
  },
  {
    id: 'lg855t-e', category: 'loaders', subcategory: 'mall-c250', model: 'LG855T-E',
    name: { zh: '电动轮式装载机', en: 'Electric Wheel Loader', ru: 'Электрический колёсный погрузчик' },
  },
  {
    id: '956gf', category: 'loaders', subcategory: 'mall-c262', model: '956GF',
    name: { zh: '5吨级轮式装载机', en: '5-tonne Wheel Loader', ru: 'Колёсный погрузчик 5 т' },
  },
  {
    id: '955t', category: 'loaders', subcategory: 'mall-c262', model: '955T',
    name: { zh: '5吨级轮式装载机', en: '5-tonne Wheel Loader', ru: 'Колёсный погрузчик 5 т' },
  },
  {
    id: '956t', category: 'loaders', subcategory: 'mall-c262', model: '956T',
    name: { zh: '6吨级轮式装载机', en: '6-tonne Wheel Loader', ru: 'Колёсный погрузчик 6 т' },
  },
  {
    id: '955gf', category: 'loaders', subcategory: 'mall-c262', model: '955GF',
    name: { zh: '5吨级重载装载机', en: '5-tonne Heavy-duty Loader', ru: 'Погрузчик повышенной грузоподъёмности' },
  },
  {
    id: heroEquipmentId, category: 'mining-trucks', model: 'NTE240',
    name: { zh: '电传动矿用自卸车', en: 'Electric Drive Mining Truck', ru: 'Карьерный самосвал с электроприводом' },
  },
  {
    id: 'nte200', category: 'mining-trucks', model: 'NTE200',
    name: { zh: '电传动矿用自卸车', en: 'Electric Drive Mining Truck', ru: 'Карьерный самосвал с электроприводом' },
  },
  {
    id: 'nte260', category: 'mining-trucks', model: 'NTE260',
    name: { zh: '电传动矿用自卸车', en: 'Electric Drive Mining Truck', ru: 'Карьерный самосвал с электроприводом' },
  },
  {
    id: 'nte150', category: 'mining-trucks', model: 'NTE150',
    name: { zh: '电传动矿用自卸车', en: 'Electric Drive Mining Truck', ru: 'Карьерный самосвал с электроприводом' },
  },
  {
    id: 'nte330', category: 'mining-trucks', model: 'NTE330',
    name: { zh: '电传动矿用自卸车', en: 'Electric Drive Mining Truck', ru: 'Карьерный самосвал с электроприводом' },
  },
  {
    id: 'tr100e', category: 'mining-trucks', model: 'TR100E',
    name: { zh: '机械传动矿用自卸车', en: 'Mechanical Drive Mining Truck', ru: 'Карьерный самосвал с механическим приводом' },
  },
  {
    id: 'sd17t-g', category: 'bulldozers', model: 'SD17T-G',
    name: { zh: '推土机', en: 'Bulldozer', ru: 'Бульдозер' },
  },
  {
    id: 'dh17-g', category: 'bulldozers', model: 'DH17-G',
    name: { zh: '全液压推土机', en: 'Hydrostatic Bulldozer', ru: 'Гидростатический бульдозер' },
  },
  {
    id: 'sd34-g', category: 'bulldozers', model: 'SD34-G',
    name: { zh: '大型推土机', en: 'Heavy Bulldozer', ru: 'Тяжёлый бульдозер' },
  },
  {
    id: '717gf', category: 'motor-graders', model: '717GF',
    name: { zh: '平地机', en: 'Motor Grader', ru: 'Автогрейдер' },
  },
  {
    id: '719gf', category: 'motor-graders', model: '719GF',
    name: { zh: '平地机', en: 'Motor Grader', ru: 'Автогрейдер' },
  },
  {
    id: '726gf', category: 'motor-graders', model: '726GF',
    name: { zh: '平地机', en: 'Motor Grader', ru: 'Автогрейдер' },
  },
  {
    id: '722gf', category: 'motor-graders', model: '722GF',
    name: { zh: '平地机', en: 'Motor Grader', ru: 'Автогрейдер' },
  },
  {
    id: '732gf', category: 'motor-graders', model: '732GF',
    name: { zh: '大功率平地机', en: 'High-power Motor Grader', ru: 'Автогрейдер высокой мощности' },
  },
  {
    id: 'stg335c-10', category: 'motor-graders', model: 'STG335C-10',
    name: { zh: '矿用平地机', en: 'Mining Motor Grader', ru: 'Карьерный автогрейдер' },
  },
  {
    id: 'clw5251gsscdp', category: 'specialty-trucks', model: 'CLW5251GSSCDP',
    name: { zh: '洒水车', en: 'Water Sprinkler Truck', ru: 'Поливомоечная машина' },
  },
  {
    id: 'csc5180gjyb6', category: 'specialty-trucks', model: 'CSC5180GJYB6',
    name: { zh: '加油车', en: 'Refueling Truck', ru: 'Автотопливозаправщик' },
  },
  {
    id: 'dust-suppression-truck', category: 'specialty-trucks', model: 'CL5185TDYZ6YC',
    name: { zh: '多功能抑尘车', en: 'Dust Suppression Truck', ru: 'Пылеподавляющая машина' },
  },
  {
    id: 'jc-jaw-crusher', category: 'crushing-screening', model: 'JC',
    name: { zh: '颚式破碎机', en: 'Jaw Crusher', ru: 'Щёковая дробилка' },
  },
  {
    id: 'hs-impact-crusher', category: 'crushing-screening', model: 'HS',
    name: { zh: '反击式破碎机', en: 'Impact Crusher', ru: 'Роторная дробилка' },
  },
  {
    id: 'ykr-vibrating-screen', category: 'crushing-screening', model: 'YKR-H/SK',
    name: { zh: '圆振动筛', en: 'Circular Vibrating Screen', ru: 'Грохот с круговыми колебаниями' },
  },
  {
    id: 'mc-cone-crusher', category: 'crushing-screening', model: 'MC',
    name: { zh: '多缸圆锥破碎机', en: 'Multi-cylinder Cone Crusher', ru: 'Многогидроцилиндровая конусная дробилка' },
  },
  {
    id: 'gc-gyratory-crusher', category: 'crushing-screening', model: 'GC',
    name: { zh: '旋回破碎机', en: 'Gyratory Crusher', ru: 'Конусная дробилка крупного дробления' },
  },
  {
    id: 'hfs-v-screen', category: 'crushing-screening', model: 'HFS/V',
    name: { zh: '液压高频振动筛', en: 'Hydraulic High-frequency Screen', ru: 'Высокочастотный гидравлический грохот' },
  },
  {
    id: 'gzg-vibrating-feeder', category: 'feeding-conveying', model: 'GZG',
    name: { zh: '电机振动给料机', en: 'Motor-driven Vibrating Feeder', ru: 'Вибрационный питатель с электроприводом' },
  },
  {
    id: 'dt-belt-conveyor', category: 'feeding-conveying', model: 'DT75 / DTⅡ / DTⅡ(A)',
    name: { zh: '固定带式输送机', en: 'Fixed Belt Conveyor', ru: 'Стационарный ленточный конвейер' },
  },
  {
    id: 'dg-pipe-belt-conveyor', category: 'feeding-conveying', model: 'DG',
    name: { zh: '圆管带式输送机', en: 'Pipe Belt Conveyor', ru: 'Трубчатый ленточный конвейер' },
  },
  {
    id: 'ball-mill', category: 'mineral-processing',
    name: { zh: '球磨机', en: 'Ball Mill', ru: 'Шаровая мельница' }
  },
  {
    id: 'kyf-flotation-cell', category: 'mineral-processing', model: 'KYF',
    name: { zh: '浮选机', en: 'Flotation Cell', ru: 'Флотационная машина' },
  },
  {
    id: 'magnetic-separator', category: 'mineral-processing',
    name: { zh: '上吸式磁选机', en: 'Top-pick Magnetic Separator', ru: 'Магнитный сепаратор верхнего съёма' },
  },
  {
    id: 'center-drive-thickener', category: 'dewatering-drying',
    name: { zh: '中心传动式浓缩机', en: 'Center-drive Thickener', ru: 'Сгуститель с центральным приводом' },
  },
  {
    id: 'filter-press', category: 'dewatering-drying',
    name: { zh: '智能压滤机', en: 'Intelligent Filter Press', ru: 'Автоматизированный фильтр-пресс' },
  },
  {
    id: 'rotary-dryer', category: 'dewatering-drying',
    name: { zh: '回转式烘干机', en: 'Rotary Dryer', ru: 'Барабанная сушилка' },
  },
  {
    id: 'weichai-generator', category: 'power-air', model: '2812–4125 kVA',
    name: { zh: '柴油发电机组', en: 'Diesel Generator Set', ru: 'Дизельная генераторная установка' },
  },
  {
    id: 'screw-air-compressor', category: 'power-air',
    name: { zh: '螺杆式空气压缩机', en: 'Screw Air Compressor', ru: 'Винтовой воздушный компрессор' },
  },
  {
    id: 'portable-screw-compressor', category: 'power-air', model: 'LGCY-17/17T',
    name: { zh: '移动式柴油螺杆空压机', en: 'Portable Diesel Screw Air Compressor', ru: 'Передвижной дизельный винтовой компрессор' },
  },
  {
    id: 'multistage-mine-pump', category: 'mining-pumps',
    name: { zh: '矿用多级泵', en: 'Multistage Mine Pump', ru: 'Многоступенчатый шахтный насос' },
  },
  {
    id: 'dp-self-balancing-multistage-pump', category: 'mining-pumps', model: 'DP',
    name: { zh: '自平衡多级离心泵', en: 'Self-balancing Multistage Centrifugal Pump', ru: 'Самобалансирующийся многоступенчатый центробежный насос' },
  },
  {
    id: 'kaiquan-zhajiang', category: 'mining-pumps',
    name: { zh: '渣浆泵', en: 'Slurry Pump', ru: 'Шламовый насос' },
  }
]
