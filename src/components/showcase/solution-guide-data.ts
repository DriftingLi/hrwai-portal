// 解决方案选型数据：构建期从快照产品与静态方案配置派生，供 SolutionGuide island 直接渲染（不再请求产品接口）。
import type { PortalProduct } from '../../catalog/types'
import { productCategory, productCategoryName } from '../../catalog/taxonomy'
import type { PortalLocale } from '../../i18n/locale'
import { solutionCopy } from '../../content/solution-copy'
import { solutionPlans } from '../../content/solution-plans'

export interface SolutionStageGroup {
  index: number
  label: string
  note?: string
  models: PortalProduct[]
}

export interface SolutionGuidePoint {
  key: string
  title: string
  description: string
}

export interface SolutionGuideData {
  overview: string
  points: SolutionGuidePoint[]
  groups: SolutionStageGroup[]
  /** 旧页面的 workflow 排版：原始阶段数超过 6 时按网格换行展示筛选项。 */
  workflow: boolean
}

export function buildSolutionGuideData(slug: string, locale: PortalLocale, products: PortalProduct[]): SolutionGuideData | undefined {
  const plan = solutionPlans[slug]
  const copy = solutionCopy[slug]
  if (!plan || !copy) return undefined
  const byId = new Map(products.map(product => [product.id, product]))
  const groups: SolutionStageGroup[] = []
  plan.stages.forEach((stage, index) => {
    const models = stage.ids.map(id => byId.get(id)).filter((product): product is PortalProduct => Boolean(product))
    if (models.length) groups.push({ index, label: stage.label[locale], ...(stage.note ? { note: stage.note[locale] } : {}), models })
  })
  const points: SolutionGuidePoint[] = copy.products.map((key, index) => {
    const category = productCategory(key)
    return { key, title: category ? productCategoryName(category, locale) : key, description: copy[locale][index + 1] ?? '' }
  })
  return { overview: plan.overview[locale], points, groups, workflow: plan.stages.length > 6 }
}