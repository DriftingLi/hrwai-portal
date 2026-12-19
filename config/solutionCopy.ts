type Copy = [summary: string, first: string, second: string, third: string]
type Translation = Record<'zh' | 'en' | 'ru', Copy> & { products: [string, string, string] }

export const solutionCopy: Record<string, Translation> = {
  roads: {
    products: ['mixing-plants', 'pavers', 'road-rollers'],
    zh: [
      '为新建公路和旧路翻修搭配开挖、拌合、摊铺与压实设备。提供路面类型、施工宽度、日计划工程量和运距，获取设备配置建议。',
      '先区分水稳料、沥青混合料和水泥混凝土，再按施工高峰期的用量选产能。注意区分吨与立方米。',
      '按车道宽度和单层厚度选熨平板，核对最窄作业面能否通行，以及宽幅路段是否需要并机摊铺。',
      '砂砾路基可选单钢轮，沥青面层可搭配双钢轮与轮胎压路机。路缘和井周预留小型设备作业空间。',
    ],
    en: [
      'Plan excavation, mixing, paving and compaction for new roads or resurfacing. Share the pavement type, working width, daily target and haul distance for equipment recommendations.',
      'Choose a plant for stabilized soil, asphalt or concrete. Size it for peak demand and check whether output is quoted in tonnes or cubic metres.',
      'Match the screed to lane width and lift thickness. Check clearance at narrow points and whether wide sections need two pavers working together.',
      'Consider a single drum for granular fill and tandem or pneumatic rollers for asphalt. Allow room for compact rollers at curbs and manholes.',
    ],
    ru: [
      'Подберём технику для строительства и ремонта дорог от выемки грунта до уплотнения покрытия. Укажите тип покрытия, ширину работ, суточный объём и дальность перевозки.',
      'Выберите установку для укреплённого грунта, асфальтобетона или бетона. Сверьте пиковый расход с производительностью в тоннах или кубометрах в час.',
      'Подберите плиту по ширине полосы и толщине слоя. Проверьте проход на узких участках и необходимость совместной работы двух укладчиков на широких.',
      'Для гравийной насыпи рассмотрите одновальцовый каток, для асфальта — двухвальцовый и пневмоколёсный. У бордюров и люков предусмотрите место для малого катка.',
    ],
  },
  warehousing: {
    products: ['large-forklifts', 'small-forklifts', 'feeding-conveying'],
    zh: [
      '从月台卸车到货架补货，先找出托盘周转最慢的一段。提供托盘尺寸、最窄通道和最高货位，就能对比不同搬运组合。',
      '整托卸车和跨区转运可考虑电动平衡重叉车，核对载荷中心和门架收起高度。',
      '货架补货可比较堆高车与前移式叉车，关注最高货位的剩余承载能力和转弯空间。',
      '固定线路连续出库可配置辊道输送设备，按峰值托盘数和交接高度匹配。',
    ],
    en: [
      'Trace pallets from the dock to the rack to find where queues form. Share pallet dimensions, the narrowest aisle and the highest storage level.',
      'Consider electric counterbalance trucks for unloading and transfers. Check the load centre and lowered mast height.',
      'Compare stackers and reach trucks for replenishment, especially residual capacity at the top shelf and turning space.',
      'For steady outbound traffic on a fixed route, size roller conveyors by peak pallet flow and transfer height.',
    ],
    ru: [
      'Проследите путь палеты от рампы до стеллажа и отметьте места ожидания. Укажите размеры палет, самый узкий проход и высоту верхнего яруса.',
      'Для разгрузки и перевозки палет между зонами рассмотрите электропогрузчики с противовесом. Уточните центр тяжести груза и высоту сложенной мачты.',
      'Для пополнения стеллажей сравните штабелёры и ричтраки по остаточной грузоподъёмности на верхнем ярусе и радиусу поворота.',
      'Для постоянного маршрута отгрузки подберите роликовый конвейер по пиковому потоку палет и высоте передачи.',
    ],
  },
  construction: {
    products: ['excavators', 'loaders', 'bulldozers'],
    zh: [
      '基坑开挖、场内倒运和回填往往共用一条通道。提供总平面图、出入口宽度和每日土方量，便于安排设备进场顺序。',
      '基础开挖以坑深和作业半径为起点，临近围挡时可比较短尾机型。',
      '砂石装车和堆料时，按车厢侧板高度与物料密度选择卸载高度和斗容。',
      '大面积回填粗平可选履带式推土机，结合地面条件和分层铺料宽度选择铲刀。',
    ],
    en: [
      'Excavation, material handling and backfilling often share one access road. A site plan, gate width and daily earth volume help sequence deliveries.',
      'Start with foundation depth and working radius. Compare short-tail excavators near perimeter walls.',
      'For loading aggregate, match dump height and bucket volume to truck sides and material density.',
      'For rough grading over broad fills, compare crawler dozers by ground conditions and blade width per pass.',
    ],
    ru: [
      'Для котлована, перевозки грунта и обратной засыпки часто используют один проезд. План площадки, ширина въезда и суточный объём работ помогут определить порядок подачи техники.',
      'Для котлована важны глубина и рабочий радиус. У ограждений рассмотрите модели с укороченной задней частью.',
      'При погрузке песка и щебня подберите высоту выгрузки и объём ковша по высоте борта и плотности материала.',
      'Для черновой планировки засыпки на большой площади подберите гусеничный бульдозер с учётом грунта и ширины прохода.',
    ],
  },
  ports: {
    products: ['loaders', 'large-forklifts', 'specialty-trucks'],
    zh: [
      '散货堆场和件杂货月台的作业节奏不同。按货种、单件重量、船期高峰和堆场距离分开核算装卸与转运需求。',
      '煤炭、砂石等散料装车，按堆高、物料密度与车辆到场间隔比较铲斗配置。',
      '重型托盘和成捆货物转运，提供货物外形与重心位置，核对属具安装后的承载能力。',
      '泊位到堆场的固定短驳，按单趟载量、往返时间和装卸等待时间估算车辆数量。',
    ],
    en: [
      'Bulk yards and breakbulk docks have different peaks. Plan handling and transfers separately using cargo type, unit weight, vessel schedule and yard distance.',
      'For coal or aggregate, compare loader buckets by pile height, bulk density and truck arrival intervals.',
      'For heavy pallets and bundles, provide dimensions and centre of gravity to check capacity with the attachment fitted.',
      'For berth-to-yard shuttles, estimate fleet size from payload, round-trip time and loading queues.',
    ],
    ru: [
      'Пики нагрузки на площадках навалочных и штучных грузов различаются. Для расчёта укажите тип груза, массу единицы, график судозаходов и расстояние до склада.',
      'Для угля и щебня подберите ковш по высоте штабеля, насыпной плотности и интервалу подачи машин.',
      'Для тяжёлых палет и пакетов укажите габариты и центр тяжести, чтобы проверить грузоподъёмность с навесным оборудованием.',
      'Для рейсов от причала до склада рассчитайте парк по массе груза за рейс, времени оборота и ожиданию погрузки.',
    ],
  },
  mining: {
    products: ['drill-rigs', 'mining-trucks', 'excavators'],
    zh: [
      '露天矿需要让钻孔、采装和运输能力相互匹配。请提供岩性、台阶高度、目标班产和运输线路纵坡。',
      '根据岩石特性、孔径和孔深比较钻机，并核对现场供气条件。',
      '按有效载重、重载上坡路段和往返周期核算矿用自卸车需求。',
      '根据矿卡车厢容积和目标装车斗数反推斗容，再结合岩石块度选择铲斗。',
    ],
    en: [
      'Balance drilling, loading and haulage in open pits. Share rock type, bench height, target tonnes per shift and the haul road gradient.',
      'Compare rigs by rock properties, hole diameter and depth. Check the available air supply.',
      'Estimate haul truck demand using payload, loaded uphill segments and cycle time.',
      'Work back from truck body volume and target passes per truck, then select a bucket for the rock size.',
    ],
    ru: [
      'На карьере согласуйте производительность бурения, погрузки и вывоза. Укажите тип породы, высоту уступа, план добычи за смену и уклон дороги.',
      'Сравните буровые установки по свойствам породы, диаметру и глубине скважин. Уточните параметры подачи воздуха.',
      'Рассчитайте число самосвалов по полезной нагрузке, подъёмам с грузом и времени рейса.',
      'Определите объём ковша по кузову самосвала и числу циклов загрузки. Учтите крупность породы.',
    ],
  },
  agriculture: {
    products: ['loaders', 'excavators', 'small-forklifts'],
    zh: [
      '收获季的散料装卸、林场清理和库内码垛对设备的要求各不相同。请说明物料形态、地面条件和棚库净高。',
      '粮食和饲料等轻质散料周转，比较轻物料斗容积和卸料高度。',
      '农田排水沟清理和林道修整，按沟宽、地面承载条件和作业半径比较小型挖掘机。',
      '袋装物资上托后入库，可按托盘尺寸、地坪情况和堆垛层数选搬运车或堆高车。',
    ],
    en: [
      'Harvest loading, forest track upkeep and indoor stacking call for different equipment. Describe the material, ground conditions and shed clearance.',
      'For grain and feed, compare light-material buckets by volume and discharge height.',
      'For drainage channels and forest tracks, compare compact excavators by ditch width, ground bearing capacity and reach.',
      'For palletised bags, choose pallet trucks or stackers by pallet size, floor condition and stacking levels.',
    ],
    ru: [
      'Погрузка урожая, уход за лесными дорогами и штабелирование требуют разной техники. Укажите вид материала, состояние грунта и высоту проёмов склада.',
      'Для зерна и кормов сравните ковши для лёгких материалов по объёму и высоте выгрузки.',
      'Для очистки канав и ремонта лесных дорог подберите мини-экскаватор по ширине канавы, несущей способности грунта и вылету.',
      'Для мешков на палетах выбирайте тележку или штабелёр по размерам поддона, состоянию пола и числу ярусов.',
    ],
  },
  manufacturing: {
    products: ['large-forklifts', 'small-forklifts', 'feeding-conveying'],
    zh: [
      '把原料入库、工位补料和成品出库分开规划。提供班次、工位间距和每小时配送批次，便于匹配车辆与输送线。',
      '模具或整托原料转运，按最重工件、载荷中心和厂房门高比较平衡重叉车。',
      '多工位小批量补料，按通道宽度、每趟托盘数与停靠频率选择电动搬运车。',
      '生产节拍稳定的工序之间，按工件底面、线速和交接高度匹配皮带或辊道输送机。',
    ],
    en: [
      'Plan receiving, line feeding and dispatch separately. Share shift patterns, station spacing and deliveries per hour to match trucks and conveyors.',
      'For dies or palletised materials, compare counterbalance trucks by maximum load, load centre and doorway height.',
      'For small batches across stations, select electric pallet trucks by aisle width, pallets per trip and stop frequency.',
      'Between stations with a regular cycle, choose belt or roller conveyors by product base, line speed and transfer height.',
    ],
    ru: [
      'Разделите приёмку сырья, снабжение рабочих мест и отгрузку. Укажите сменность, расстояния между постами и число подач в час.',
      'Для пресс-форм и сырья на палетах сравните погрузчики с противовесом по массе груза, центру тяжести и высоте ворот.',
      'Для частых поставок малыми партиями подберите электротележки по ширине прохода, числу палет за рейс и частоте остановок.',
      'Между постами с постоянным тактом выберите ленточный или роликовый конвейер по форме основания изделия, скорости и высоте передачи.',
    ],
  },
  parts: {
    products: ['forklift-parts', 'attachments-accessories', 'tools-consumables'],
    zh: [
      '从设备铭牌和旧件照片开始核对配件。请附整机型号、序列号、零件号和需求数量，并区分紧急维修与周期保养。',
      '制动、液压和传动件按整机序列号与原件编号交叉核对，接口和尺寸可用带标尺的照片补充。',
      '更换货叉或夹具时，提供挂架等级、安装尺寸和货物规格，确认与整机的适配性。',
      '按保养周期整理滤芯、密封件和工具清单，注明在用台数与下次保养时间，便于分批备货。',
    ],
    en: [
      'Start with the machine plate and photos of the old part. Include model, serial number, part number and quantity. Separate urgent repairs from scheduled service.',
      'For brake, hydraulic and transmission parts, cross-check serial and original part numbers. Include a scale in photos of fittings.',
      'For replacement forks or clamps, provide carriage class, mounting dimensions and load details to confirm compatibility.',
      'List filters, seals and tools by service interval. Include fleet size and next service dates to plan deliveries.',
    ],
    ru: [
      'Начните с фото заводской таблички и старой детали. Укажите модель, серийный номер, артикул и количество. Отделите срочный ремонт от планового обслуживания.',
      'Для тормозов, гидравлики и трансмиссии сверьте серийный номер машины с артикулом детали. Сфотографируйте соединения рядом с линейкой.',
      'Для замены вил или захвата укажите класс каретки, монтажные размеры и параметры груза для проверки совместимости.',
      'Составьте список фильтров, уплотнений и инструментов по интервалам обслуживания. Укажите число машин и даты следующего ТО для поставки партиями.',
    ],
  },
}
