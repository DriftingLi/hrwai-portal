// 案例/方案列表的查询态 robots：静态基础页可索引；任何旧筛选/分页 query 激活时恢复 noindex,follow。
export const SHOWCASE_INDEXABLE_ROBOTS = 'index,follow'
export const SHOWCASE_NOINDEX_ROBOTS = 'noindex,follow'

const CASE_QUERY_KEYS = ['type', 'country', 'industry', 'category', 'q', 'page'] as const

export type ShowcaseSeoMode = 'case-index' | 'case-detail' | 'solution-index' | 'solution-detail'

export function showcaseQueryActive(mode: ShowcaseSeoMode, search: string): boolean {
  if (mode !== 'case-index' && mode !== 'solution-index') return false
  const params = new URLSearchParams(search)
  if (mode === 'solution-index') return (params.get('industry') ?? '') !== ''
  return CASE_QUERY_KEYS.some(key => (params.get(key) ?? '') !== '')
}

export function showcaseRobots(mode: ShowcaseSeoMode, search: string): string {
  return showcaseQueryActive(mode, search) ? SHOWCASE_NOINDEX_ROBOTS : SHOWCASE_INDEXABLE_ROBOTS
}

/** 在浏览器内同步 head 的 robots meta：查询态写入 noindex,follow，回到基础页/PopState 时恢复 index,follow。 */
export function applyShowcaseRobots(doc: Document, mode: ShowcaseSeoMode, search: string): string {
  const content = showcaseRobots(mode, search)
  let meta = doc.head.querySelector('meta[name="robots"]')
  if (!meta) {
    meta = doc.createElement('meta')
    meta.setAttribute('name', 'robots')
    doc.head.appendChild(meta)
  }
  meta.setAttribute('content', content)
  return content
}
