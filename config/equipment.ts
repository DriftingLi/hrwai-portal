export const equipmentGroups = {
  drilling: { zh: '钻孔', en: 'Drilling' },
  loading: { zh: '采装', en: 'Excavation & Loading' },
  haulage: { zh: '运输', en: 'Haulage' },
  crushing: { zh: '破碎筛分', en: 'Crushing & Screening' },
  processing: { zh: '选矿', en: 'Mineral Processing' },
  dewatering: { zh: '脱水', en: 'Dewatering' },
  support: { zh: '辅助设备', en: 'Support Equipment' }
} as const

export type EquipmentGroup = keyof typeof equipmentGroups
type Bilingual = { zh: string; en: string }

interface Equipment {
  id: string
  group: EquipmentGroup
  name: Bilingual
  model?: string
  maker?: Bilingual
}

export const heroEquipmentId = 'nte240'

export function equipmentImage(id: string) {
  return '/images/equipment/' + id + '.webp'
}

// Worksheet image rows 2–25, in the original order. Row 26 has no photo.
export const equipment: Equipment[] = [
  {
    id: 'zgyx-420ta-1', group: 'drilling', model: 'ZGYX 420TA-1',
    name: { zh: '分体式露天潜孔钻机', en: 'Surface DTH Drill Rig' },
    maker: { zh: '浙江志高机械', en: 'Zhigao Machinery' }
  },
  {
    id: 'sy75c', group: 'loading', model: 'SY75C',
    name: { zh: '小型液压挖掘机', en: 'Compact Hydraulic Excavator' },
    maker: { zh: '三一重工', en: 'SANY' }
  },
  {
    id: 'sw955k-s', group: 'loading', model: 'SW955K-S',
    name: { zh: '轮式装载机', en: 'Wheel Loader' },
    maker: { zh: '三一重工', en: 'SANY' }
  },
  {
    id: 'lg855t-e', group: 'loading', model: 'LG855T-E',
    name: { zh: '电动轮式装载机', en: 'Electric Wheel Loader' },
    maker: { zh: '龙工', en: 'Lonking' }
  },
  {
    id: heroEquipmentId, group: 'haulage', model: 'NTE240',
    name: { zh: '电传动矿用自卸车', en: 'Electric Drive Mining Truck' },
    maker: { zh: '北方股份', en: 'NHL' }
  },
  {
    id: 'sd17t-g', group: 'haulage', model: 'SD17T-G',
    name: { zh: '推土机', en: 'Bulldozer' },
    maker: { zh: '山推', en: 'Shantui' }
  },
  {
    id: '717gf', group: 'haulage', model: '717GF',
    name: { zh: '平地机', en: 'Motor Grader' },
    maker: { zh: '国机常林', en: 'SINOMACH Changlin' }
  },
  {
    id: 'clw5251gsscdp', group: 'haulage', model: 'CLW5251GSSCDP',
    name: { zh: '洒水车', en: 'Water Sprinkler Truck' },
    maker: { zh: '程力专汽', en: 'Chengli Special Automobile' }
  },
  {
    id: 'csc5180gjyb6', group: 'haulage', model: 'CSC5180GJYB6',
    name: { zh: '加油车', en: 'Refueling Truck' },
    maker: { zh: '楚胜汽车', en: 'Chusheng Vehicle Group' }
  },
  {
    id: 'jc-jaw-crusher', group: 'crushing', model: 'JC',
    name: { zh: '颚式破碎机', en: 'Jaw Crusher' },
    maker: { zh: '南昌矿机', en: 'Nanchang Mineral Systems' }
  },
  {
    id: 'hs-impact-crusher', group: 'crushing', model: 'HS',
    name: { zh: '反击式破碎机', en: 'Impact Crusher' },
    maker: { zh: '南昌矿机', en: 'Nanchang Mineral Systems' }
  },
  {
    id: 'ykr-vibrating-screen', group: 'crushing', model: 'YKR-H/SK',
    name: { zh: '圆振动筛', en: 'Circular Vibrating Screen' },
    maker: { zh: '南昌矿机', en: 'Nanchang Mineral Systems' }
  },
  {
    id: 'gzg-vibrating-feeder', group: 'crushing', model: 'GZG',
    name: { zh: '电机振动给料机', en: 'Motor-driven Vibrating Feeder' },
    maker: { zh: '河南威猛', en: 'Winner Group' }
  },
  {
    id: 'dt-belt-conveyor', group: 'crushing', model: 'DT75 / DTⅡ / DTⅡ(A)',
    name: { zh: '固定带式输送机', en: 'Fixed Belt Conveyor' },
    maker: { zh: '衡阳运输机械', en: 'Hengyang Conveying Machinery' }
  },
  {
    id: 'ball-mill', group: 'processing',
    name: { zh: '球磨机', en: 'Ball Mill' }
  },
  {
    id: 'kyf-flotation-cell', group: 'processing', model: 'KYF',
    name: { zh: '浮选机', en: 'Flotation Cell' },
    maker: { zh: '北矿机电', en: 'BGRIMM Machinery' }
  },
  {
    id: 'magnetic-separator', group: 'processing',
    name: { zh: '上吸式磁选机', en: 'Top-pick Magnetic Separator' },
    maker: { zh: '山东华特磁电', en: 'Huate Magnet' }
  },
  {
    id: 'bk-conditioning-tank', group: 'processing', model: 'BK',
    name: { zh: '矿浆调浆搅拌槽', en: 'Slurry Conditioning Tank' },
    maker: { zh: '北矿机电', en: 'BGRIMM Machinery' }
  },
  {
    id: 'center-drive-thickener', group: 'dewatering',
    name: { zh: '中心传动式浓缩机', en: 'Center-drive Thickener' },
    maker: { zh: '浙江黄金机械厂', en: 'Zhejiang Gold Machinery' }
  },
  {
    id: 'filter-press', group: 'dewatering',
    name: { zh: '智能压滤机', en: 'Intelligent Filter Press' },
    maker: { zh: '景津装备', en: 'Jingjin Equipment' }
  },
  {
    id: 'rotary-dryer', group: 'dewatering',
    name: { zh: '回转式烘干机', en: 'Rotary Dryer' },
    maker: { zh: '江苏鹏飞', en: 'Jiangsu Pengfei Group' }
  },
  {
    id: 'weichai-generator', group: 'support', model: '2812–4125 kVA',
    name: { zh: '柴油发电机组', en: 'Diesel Generator Set' },
    maker: { zh: '潍柴动力', en: 'Weichai Power' }
  },
  {
    id: 'screw-air-compressor', group: 'support',
    name: { zh: '螺杆式空气压缩机', en: 'Screw Air Compressor' },
    maker: { zh: '开山集团', en: 'Kaishan Group' }
  },
  {
    id: 'multistage-mine-pump', group: 'support',
    name: { zh: '矿用多级泵', en: 'Multistage Mine Pump' },
    maker: { zh: '凯泉泵业', en: 'Kaiquan Pump' }
  }
]
