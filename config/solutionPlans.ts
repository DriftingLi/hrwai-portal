import type { PortalLocale } from '~/utils/portalLocale'

type Text = Record<PortalLocale, string>
const text = (zh: string, en: string, ru: string): Text => ({ zh, en, ru })
const stage = (zh: string, en: string, ru: string, ...ids: string[]) => ({ label: text(zh, en, ru), ids })
type Plan = {
  overview: Text
  stages: ReturnType<typeof stage>[]
  related: string[]
}

export const solutionPlans: Record<string, Plan> = {
  mining: {
    overview: text(
      '从破碎站每小时能接收的矿量倒推车队规模。先记录挖机装满一车的时间，再把重载上坡、卸料排队和空车回程计入一个循环。若矿卡常在卸料口排队，先检查料仓缓冲和筛分能力。若挖机经常等车，则要复核运距和班次安排。',
      'Start with the tonnes the crusher can accept each hour. Time one truck loading cycle, then add the uphill haul, tipping queue and empty return. A queue at the hopper calls for a check of surge capacity and screening throughput. If the excavator waits for trucks, review haul distances and shift schedules.',
      'Начните с часовой производительности дробильного участка. Замерьте время загрузки самосвала, подъёма с грузом, ожидания разгрузки и обратного рейса. Если у бункера очередь, проверьте его запас вместимости и пропускную способность грохота. Если простаивает экскаватор, уточните длину маршрута и график рейсов.',
    ),
    stages: [
      stage('钻孔', 'Drilling', 'Бурение', 'zgyx-420ta-1', 'zega-d345a', 'zega-d535t'),
      stage('采装', 'Loading', 'Выемка и погрузка', 'sy485h-s', 'prd-000334', 'prd-000323'),
      stage('运输', 'Haulage', 'Перевозка', 'nte240', 'nte200', 'tr100e'),
      stage('破碎筛分', 'Crushing & screening', 'Дробление и грохочение', 'jc-jaw-crusher', 'mc-cone-crusher', 'ykr-vibrating-screen'),
      stage('给料输送', 'Material transfer', 'Подача и транспортировка', 'gzg-vibrating-feeder', 'dt-belt-conveyor', 'dg-pipe-belt-conveyor'),
    ],
    related: ['roads', 'construction', 'ports', 'parts', 'manufacturing', 'warehousing'],
  },
  roads: {
    overview: text(
      '把路线按挖方段、填方段和交叉口拆开，先在图上标出土方去向与车辆掉头点。开挖设备按每班出土量配置，推土机负责短距离摊铺，平地机跟进修整横坡。遇到雨后含水量变化，可单独记录每段的往返时间和返工次数，调整下一班的作业顺序。',
      'Divide the route into cuts, fills and junctions. Mark spoil destinations and turning points. Size excavators for each shift, use dozers to spread material over short distances and follow with graders to shape the crossfall. After rain, compare travel times and rework by section before scheduling the next shift.',
      'Разделите трассу на выемки, насыпи и перекрёстки. Отметьте пункты выгрузки и разворота. Подберите экскаваторы по сменному объёму, бульдозеры для распределения грунта, а грейдеры для профилирования. После дождя сравните время рейсов и объём повторных проходов по участкам.',
    ),
    stages: [
      stage('沟槽与挖方', 'Excavation', 'Выемка грунта', 'sy215c-s', 'sy75c', 'prd-000337'),
      stage('路基摊铺', 'Spreading', 'Распределение грунта', 'sd17t-g', 'dh17-g', 'sd34-g'),
      stage('路面精平', 'Grading', 'Планировка', '717gf', '719gf', '722gf'),
      stage('现场保障', 'Site support', 'Обслуживание участка', 'clw5251gsscdp', 'dust-suppression-truck', 'csc5180gjyb6'),
    ],
    related: ['construction', 'mining', 'agriculture', 'ports', 'parts', 'manufacturing'],
  },
  warehousing: {
    overview: text(
      '以一批到货托盘为例，记录卸车、暂存、上架和拣选各用了几分钟。若卸货口常被占满，可用平衡重叉车完成卸车，托盘车接力送往货架区，前移式叉车专注高位存取。按最忙一小时的托盘量核算车辆，再给充电和交接班留出时间。',
      'Follow a pallet batch through unloading, staging, putaway and picking. If the dock stays full, unload with a counterbalance truck, relay pallets to the aisles with pallet trucks and reserve reach trucks for high racks. Size the fleet for the busiest hour and allow time for charging and shift handovers.',
      'Замерьте время разгрузки, временного хранения, размещения и отбора партии палет. Если рампа перегружена, поручите выгрузку погрузчику с противовесом, подвоз к стеллажам тележкам, а работу на высоте ричтракам. Учтите пиковый час, зарядку и пересменку.',
    ),
    stages: [
      stage('月台卸车', 'Dock unloading', 'Разгрузка', '1', '2', '3'),
      stage('水平搬运', 'Pallet transfer', 'Перемещение палет', 'prd-000024', 'prd-000025', 'prd-000026'),
      stage('货架存取', 'Racking', 'Работа со стеллажами', '5', '6', 'prd-000032'),
    ],
    related: ['manufacturing', 'ports', 'parts', 'agriculture', 'construction', 'mining'],
  },
  construction: {
    overview: text(
      '把施工场地分成开挖面、临时堆场和装车点。地下室入口、围挡转角和临时坡道往往比主作业面更限制设备尺寸。可先用小挖处理边角与管沟，再由中型挖机承担集中出土。安排装载机转运前，核对土方车到场间隔和堆场可容纳的土方量。',
      'Map the excavation face, temporary stockpile and loading point. Basement entrances, tight corners and ramps often limit machine size. Compact excavators can handle edges and utility trenches while larger machines remove bulk soil. Compare truck arrivals with stockpile capacity before assigning a loader.',
      'Нанесите на план забой, временный отвал и место погрузки. Размер техники часто ограничивают въезд в подвал, углы ограждения и пандусы. Для траншей и кромок подойдёт мини-экскаватор, для основного объёма — средний. Сопоставьте интервалы подачи машин с вместимостью отвала.',
    ),
    stages: [
      stage('狭窄空间', 'Confined sites', 'Стеснённые условия', 'prd-000326', 'prd-000344', 'sy75c'),
      stage('基坑开挖', 'Foundations', 'Котлованы', 'sy215c-s', 'sy305h-s', 'prd-000322'),
      stage('装车转运', 'Loading', 'Погрузка', 'sw955k-s', '956gf', 'lg855t-e'),
      stage('回填整地', 'Backfilling', 'Обратная засыпка', 'sd17t-g', 'dh17-g'),
    ],
    related: ['roads', 'mining', 'parts', 'ports', 'agriculture', 'manufacturing'],
  },
  ports: {
    overview: text(
      '按船期把一个班次拆成集中卸货、堆场转运和集港装车三个时段。散料线重点记录铲斗装满率与车辆等待时间，件杂货线按货物形状区分托盘、纸卷和软包。两条线共用堆场时，把换属具、空驶和补能时间一并算入周转周期。',
      'Map the vessel schedule to unloading, yard transfer and dispatch windows. Track bucket fill and truck queues for bulk cargo. Separate pallets, paper rolls and bales on the breakbulk line. Where routes share a yard, include attachment changes, empty travel and refuelling in the cycle.',
      'Разбейте смену по графику судов на разгрузку, перемещение по складу и отгрузку. Для насыпных грузов учитывайте наполнение ковша и очереди машин. Для штучных грузов разделите палеты, рулоны и тюки. На общем складе учтите смену захватов, холостой ход и заправку.',
    ),
    stages: [
      stage('散货堆取', 'Bulk handling', 'Навалочные грузы', 'sw955k-s', 'prd-000346', '956gf'),
      stage('件杂货转运', 'Breakbulk', 'Штучные грузы', '8', '9', '10'),
      stage('专用夹具', 'Cargo clamps', 'Захваты', 'prd-000041', 'prd-000042', 'prd-000170'),
      stage('散料输送', 'Conveying', 'Конвейеры', 'dt-belt-conveyor', 'dg-pipe-belt-conveyor'),
    ],
    related: ['warehousing', 'mining', 'manufacturing', 'roads', 'parts', 'construction'],
  },
  agriculture: {
    overview: text(
      '先把全年任务分成收获季集中装卸、平季沟渠维护和库内日常周转。按一天内最集中的到货量估算装载机需求，按最窄田埂和沟边作业距离筛选挖机。入库环节再核对门槛、托盘底部结构和棚内转弯空间，区分地面搬运和叠放需求。',
      'Separate harvest peaks, off-season ditch work and daily storage tasks. Estimate loader demand from the busiest delivery period. Shortlist excavators using track width and ditch reach. At the store, check thresholds, pallet openings and turning space to distinguish floor transport from stacking.',
      'Разделите сезонную разгрузку, обслуживание канав и ежедневную работу на складе. Оцените загрузку погрузчика по пиковым поставкам, а размеры экскаватора по ширине проезда и вылету. На складе проверьте пороги, проёмы поддонов и место для разворота.',
    ),
    stages: [
      stage('散料装卸', 'Bulk loading', 'Погрузка', '955t', 'sw955k-s', 'lg855t-e'),
      stage('林地与沟渠', 'Forestry & drainage', 'Лес и дренаж', 'prd-000325', 'sy75c', 'prd-000341'),
      stage('入库堆垛', 'Storage', 'Складирование', '12', '14', 'prd-000032'),
    ],
    related: ['construction', 'warehousing', 'parts', 'roads', 'manufacturing', 'ports'],
  },
  manufacturing: {
    overview: text(
      '从工位允许的最长缺料时间倒推配送频次。整托原料由叉车送至线边缓冲区，小批次物料由电动托盘车按固定路线补给。对照每条路线的停靠次数、空箱回收量和换班高峰，判断是否需要独立的成品转运车辆。',
      'Work back from the longest interruption each station can tolerate. Move full pallets to a line-side buffer by forklift and replenish small batches on fixed pallet truck routes. Compare stops, empty container returns and shift peaks to decide whether finished goods need a dedicated truck.',
      'Определите частоту подачи по допустимому перерыву на каждом посту. Целые палеты подвозите погрузчиком к линии, небольшие партии распределяйте электротележками. По числу остановок, объёму возвратной тары и пикам смены оцените потребность в отдельной машине для готовой продукции.',
    ),
    stages: [
      stage('原料入厂', 'Receiving', 'Приёмка', '2', '3', '1'),
      stage('线边配送', 'Line feeding', 'Подача к линии', 'prd-000025', 'prd-000026', 'prd-000024'),
      stage('成品堆垛', 'Finished goods', 'Готовая продукция', 'prd-000032', 'prd-000033', '6'),
    ],
    related: ['warehousing', 'parts', 'ports', 'construction', 'mining', 'agriculture'],
  },
  parts: {
    overview: text(
      '同一车型在不同生产批次中可能使用不同总成。询价时将铭牌、旧件正反面和接口近照放在同一组，标明左右位置与拆下数量。把停机急件、下一次保养用件和常备耗材分开列出，便于逐项核对替代件、包装单位与交付批次。',
      'Assemblies can change between production runs. Group the nameplate, both sides of the removed part and close-ups of connections. Note left or right fitment and quantities. Separate downtime-critical spares, next-service items and routine consumables so substitutions, pack sizes and shipments can be checked individually.',
      'Узлы одной модели могут отличаться от партии к партии. Приложите фото таблички, обеих сторон детали и соединений. Укажите сторону установки и количество. Отделите срочные позиции от деталей для ближайшего ТО и регулярных расходников, чтобы согласовать аналоги, упаковку и поставки.',
    ),
    stages: [
      stage('液压维修', 'Hydraulics', 'Гидравлика', 'prd-000106', 'prd-000310', 'prd-000311'),
      stage('货叉与属具', 'Forks & attachments', 'Вилы и захваты', 'prd-000137', 'prd-000170', 'prd-000058'),
      stage('保养耗材', 'Service supplies', 'Расходные материалы', 'prd-000307', 'prd-000174', 'prd-000316'),
    ],
    related: ['warehousing', 'manufacturing', 'agriculture', 'construction', 'ports', 'mining'],
  },
}
