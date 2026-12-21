import { describe, expect, it } from 'vitest'
import { existsSync } from 'node:fs'
import { productCategory } from '~/config/productTaxonomy'
import { solutionPlans } from '~/config/solutionPlans'
import { solutionCopy } from '~/config/solutionCopy'
import { portalLocales } from '../portalLocale'
import { storyURL } from '../showcase'
import { solutionList, solutions } from '../staticSolutions'

describe('static industry solutions', () => {
  it('lists all eight industries without a backend and rejects unknown slugs', () => {
    expect(solutionList('').total).toBe(8)
    expect(solutionList('missing').total).toBe(0)
    expect(solutionList('constructor').total).toBe(0)
    expect(Object.keys(solutionCopy).sort()).toEqual(solutions.map(s => s.code).sort())
  })
  it.each(solutions)('provides localised product recommendations for $code', s => {
    expect(solutionList(s.code).items).toEqual([s])
    expect(solutionList('', s.code).items).toEqual([s])
    expect(existsSync('public' + s.data.cover)).toBe(true)
    const plan = solutionPlans[s.code]!
    expect(plan.stages.length).toBeGreaterThanOrEqual(3)
    const ids = plan.stages.flatMap(stage => stage.ids)
    expect(new Set(ids).size).toBe(ids.length)
    expect(plan.related).toHaveLength(6)
    expect(new Set(plan.related).size).toBe(6)
    for (const id of plan.related) {
      expect(id).not.toBe(s.code)
      expect(solutionList(id).total).toBe(1)
    }
    const copy = solutionCopy[s.code]!
    expect(new Set(copy.products).size).toBe(3)
    for (const category of s.data.categories) expect(productCategory(category)).toBeDefined()
    for (const key of copy.products) expect(s.data.categories).toContain(key)
    for (const lang of portalLocales) {
      expect(storyURL(lang, 'solution', s.code)).toBe((lang === 'zh' ? '' : '/' + lang) + '/solutions/' + s.code)
      expect(s.data.languages[lang]?.title).toBeTruthy()
      expect(plan.overview[lang]).toBeTruthy()
      expect(plan.stages.every(stage => stage.label[lang] && stage.ids.length)).toBe(true)
      expect(copy[lang]).toHaveLength(4)
      expect(copy[lang].every(text => text.trim().length > 0)).toBe(true)
    }
  })
})
