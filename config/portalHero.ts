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
  slide('b', '65% 45%',
    [heroTitles.zh, '根据矿区道路坡度、单程运距和每班运量，选择矿用自卸车。', '日出时分的露天矿山与盘山运输道路'],
    [heroTitles.en, 'Compare haul trucks by road gradient, haul distance and tonnage per shift.', 'Haul roads winding through an open-pit mine at sunrise'],
    [heroTitles.ru, 'Выберите самосвал с учётом уклона дороги, расстояния перевозки и объёма работ за смену.', 'Дороги открытого карьера на рассвете']),
  slide('a', '60% 50%',
    ['矿山与工程设备', '从矿用自卸车到破碎筛分设备，按矿区工况查找设备和型号。', '露天矿区的挖掘机正在给矿用自卸车装载矿石'],
    ['Mining equipment', 'Explore haul trucks, crushers and screens for your mine’s operating conditions.', 'An excavator loading a haul truck in an open-pit mine'],
    ['Карьерная техника', 'Подберите карьерные самосвалы, дробилки и грохоты для условий вашего карьера.', 'Экскаватор загружает карьерный самосвал']),
  slide('warehouse', '30% 52%',
    ['仓储与托盘搬运', '货架有多高，通道有多宽？结合托盘重量，选择适合库内周转的叉车。', '仓库中央通道两旁成排停放的叉车'],
    ['Warehouse handling', 'Find a forklift that fits your aisles, reaches your racks and handles your pallet loads.', 'Rows of forklifts on both sides of a warehouse aisle'],
    ['Складская техника', 'Выберите погрузчик с учётом ширины проходов, высоты стеллажей и массы палет.', 'Ряды погрузчиков по обе стороны складского прохода']),
  slide('roads', '69% 65%',
    ['道路施工设备', '从路基开挖、土方摊铺到路面压实，按施工阶段搭配设备。', '摊铺机和压路机在新铺的沥青路面上作业'],
    ['Road construction', 'Plan your fleet for each stage, from earthmoving and grading to paving and compaction.', 'A paver and rollers working on fresh asphalt'],
    ['Дорожная техника', 'Подберите технику для каждого этапа работ, от земляных работ до укладки и уплотнения асфальта.', 'Асфальтоукладчик и катки на новом участке дороги']),
  slide('loading', '51% 92%',
    ['货运装卸设备', '结合货物重量、装卸高度和堆场通道宽度，选配叉车与属具。', '集装箱堆场内的重型叉车和货运卡车'],
    ['Truck loading', 'Choose forklifts and attachments for your cargo weight, lift height and yard layout.', 'A heavy forklift and a truck in a container yard'],
    ['Погрузка грузов', 'Подберите погрузчик и навесное оборудование с учётом массы груза, высоты подъёма и ширины проездов.', 'Тяжёлый погрузчик и грузовик на контейнерной площадке']),
] as const

export type PortalHeroSlide = typeof portalHeroSlides[number]
export const portalHeroPreload = portalHeroSlides[0]
export const heroAvif = {
  src: portalHeroPreload.src.replace('.webp', '.avif'),
  srcset: portalHeroPreload.srcset.replaceAll('.webp', '.avif')
}
