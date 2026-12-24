// 详情页相关推荐（相关案例 / 相关解决方案）的构建期派生：全部来自同一份快照与静态方案配置，不在浏览器请求接口。
import { productCategoryContains } from '../../catalog/taxonomy'
import { solutions } from '../../content/solutions'
import { solutionPlans } from '../../content/solution-plans'
import type { Story } from '../../content/showcase'
import { caseSummaries } from '../../snapshot/derive'
import type { PortalSnapshot } from '../../snapshot/normalize'
import type { RawCaseStory } from '../../snapshot/schema'
import { asStory } from './story-adapter'
import type { StorySectionGroup } from './types'

/** 产品详情页相关推荐：同分类解决方案 + 关联案例（均最多 3 条）。 */
export function productStoryGroups(categoryKey: string, relatedCases: RawCaseStory[]): StorySectionGroup[] {
  const groups: StorySectionGroup[] = []
  const solutionItems = categoryKey
    ? solutions.filter(solution => solution.data.categories.some(category => productCategoryContains(category, categoryKey))).slice(0, 3)
    : []
  if (solutionItems.length) groups.push({ kind: 'solution', items: solutionItems })
  const caseItems = relatedCases.slice(0, 3).map(asStory)
  if (caseItems.length) groups.push({ kind: 'case', items: caseItems })
  return groups
}

/** 案例详情页相关案例：优先 story.data.related（code 或 slug），不足时按共同行业补足，最多 3 条。 */
export function relatedCasesForStory(snapshot: PortalSnapshot, story: RawCaseStory): RawCaseStory[] {
  const summaries = caseSummaries(snapshot)
  const byKey = new Map<string, RawCaseStory>()
  for (const summary of summaries) {
    byKey.set(summary.code, summary)
    byKey.set(summary.data.slug, summary)
  }
  const picked: RawCaseStory[] = []
  for (const ref of story.data.related ?? []) {
    const match = byKey.get(ref)
    if (match && match.code !== story.code && !picked.includes(match)) picked.push(match)
    if (picked.length >= 3) break
  }
  for (const summary of summaries) {
    if (picked.length >= 3) break
    if (summary.code === story.code || picked.includes(summary)) continue
    if (summary.data.industries.some(industry => story.data.industries.includes(industry))) picked.push(summary)
  }
  return picked
}

/** 案例详情页相关推荐：同行业解决方案 + 相关案例。 */
export function caseStoryGroups(relatedSolutions: Story[], relatedCases: RawCaseStory[]): StorySectionGroup[] {
  const groups: StorySectionGroup[] = []
  if (relatedSolutions.length) groups.push({ kind: 'solution', items: relatedSolutions.slice(0, 3) })
  const caseItems = relatedCases.map(asStory)
  if (caseItems.length) groups.push({ kind: 'case', items: caseItems })
  return groups
}

/** 解决方案详情页相关方案：静态配置 solutionPlans[slug].related 指向的方案。 */
export function solutionRelatedSolutions(slug: string): Story[] {
  const plan = solutionPlans[slug]
  if (!plan) return []
  return plan.related.map(id => solutions.find(solution => solution.code === id)).filter((story): story is Story => Boolean(story))
}

/** 解决方案详情页相关推荐：相关方案（mosaic=related） + 同行业相关案例。 */
export function solutionStoryGroups(relatedSolutions: Story[], relatedCases: RawCaseStory[]): StorySectionGroup[] {
  const groups: StorySectionGroup[] = []
  if (relatedSolutions.length) groups.push({ kind: 'solution', items: relatedSolutions, mosaic: 'related' })
  const caseItems = relatedCases.map(asStory)
  if (caseItems.length) groups.push({ kind: 'case', items: caseItems })
  return groups
}
