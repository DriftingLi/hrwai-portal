// 案例列表客户端筛选/搜索/分页：与 src/snapshot/derive.ts 的 queryCases 保持同一语义（每页 12 条）。
import type { Story } from '../../content/showcase'
import { productCategoryContains } from '../../catalog/taxonomy'

export interface CaseQueryOptions {
  type?: string
  country?: string
  industry?: string
  category?: string
  q?: string
  page?: number
  pageSize?: number
}

export interface CaseQueryResult {
  items: Story[]
  page: number
  pages: number
  total: number
}

function positiveInt(value: number | undefined, fallback: number): number {
  return Number.isInteger(value) && (value as number) > 0 ? value as number : fallback
}

export function queryCasesClient(summaries: Story[], options: CaseQueryOptions = {}): CaseQueryResult {
  const keyword = (options.q ?? '').trim().toLowerCase()
  const filtered = summaries.filter(story => {
    const data = story.data
    if (options.type && data.type !== options.type) return false
    if (options.country && data.country !== options.country) return false
    if (options.industry && !data.industries.includes(options.industry)) return false
    if (options.category && !data.categories.some(category => productCategoryContains(options.category!, category))) return false
    if (!keyword) return true
    const haystack = [
      story.code,
      ...story.models.flatMap(model => [model.model ?? '', model.model_i18n?.zh ?? '']),
      ...Object.values(data.languages).flatMap(language => [language.title, language.summary])
    ].join(' ').toLowerCase()
    return haystack.includes(keyword)
  })
  const page = positiveInt(options.page, 1)
  const pageSize = positiveInt(options.pageSize, 12)
  const total = filtered.length
  const pages = total === 0 ? 0 : Math.ceil(total / pageSize)
  return {
    items: filtered.slice((page - 1) * pageSize, page * pageSize),
    page,
    pages,
    total
  }
}
