import heroTitles from './hero-titles.json'

export const portalHeroImage = '/images/equipment-hero-1280.webp'
export const portalHeroSrcset = [
  '/images/equipment-hero-480.webp 480w',
  '/images/equipment-hero-800.webp 800w',
  portalHeroImage + ' 1280w'
].join(', ')
export const portalHeroSizes = '(max-width: 760px) calc(100vw - 32px), (max-width: 1400px) 56vw, 740px'

type SlideText = [title: string, description: string, alt: string]

function slide(key: string, position: string, zh: SlideText, en: SlideText, ru: SlideText) {
  return {
    key, position,
    src: `/images/hero-${key}-1672.webp`,
    srcset: [800, 1280, 1672].map(w => `/images/hero-${key}-${w}.webp ${w}w`).join(', '),
    sizes: '100vw',
    zh, en, ru,
  }
}

// 每个场景按标题、简介、图片描述配置，来源见 hero-images.md。
export const portalHeroSlides = [
  slide('a', '60% 50%',
    [heroTitles.zh, '从矿用自卸车到破碎筛分设备，按矿区工况查找设备和型号。', '露天矿区的挖掘机正在给矿用自卸车装载矿石'],
    [heroTitles.en, 'Explore haul trucks, crushers and screens for your mine’s operating conditions.', 'An excavator loading a haul truck in an open-pit mine'],
    [heroTitles.ru, 'Подберите карьерные самосвалы, дробилки и грохоты для условий вашего карьера.', 'Экскаватор загружает карьерный самосвал']),
  slide('warehouse', '52% 52%',
    ['仓储与托盘搬运', '货架有多高，通道有多宽？结合托盘重量，选择适合库内周转的叉车。', '黄色叉车在仓库货架之间搬运托盘'],
    ['Warehouse handling', 'Find a forklift that fits your aisles, reaches your racks and handles your pallet loads.', 'A yellow forklift carrying pallets between warehouse racks'],
    ['Складская техника', 'Выберите погрузчик с учётом ширины проходов, высоты стеллажей и массы палет.', 'Жёлтый погрузчик перевозит палеты между стеллажами']),
  slide('roads', '69% 65%',
    ['道路施工设备', '从路基开挖、土方摊铺到路面压实，按施工阶段搭配设备。', '摊铺机和压路机在新铺的沥青路面上作业'],
    ['Road construction', 'Plan your fleet for each stage, from earthmoving and grading to paving and compaction.', 'A paver and rollers working on fresh asphalt'],
    ['Дорожная техника', 'Подберите технику для каждого этапа работ, от земляных работ до укладки и уплотнения асфальта.', 'Асфальтоукладчик и катки на новом участке дороги']),
  slide('loading', '59% 52%',
    ['货运装卸设备', '根据货物重量、车厢高度和场地条件，选配叉车与属具。', '叉车将托盘货物举至货车车厢'],
    ['Truck loading', 'Choose forklifts and attachments for your cargo weight, truck bed height and loading area.', 'A forklift lifting a pallet to a truck'],
    ['Погрузка грузов', 'Подберите погрузчик и навесное оборудование с учётом массы груза, высоты кузова и размеров площадки.', 'Погрузчик поднимает палету к кузову грузовика']),
] as const

export type PortalHeroSlide = typeof portalHeroSlides[number]
export const portalHeroPreload = portalHeroSlides[0]
