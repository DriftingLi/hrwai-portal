import { presets } from '~/config/solutionTiles'
import { solutionCopy } from '~/config/solutionCopy'
import { portalLocales } from './portalLocale'
import type { Story, Stories } from './showcase'

export const solutions: Story[] = Array.from(presets, ([slug, tile]) => ({
  kind: 'solution',
  code: slug,
  publishedAt: '',
  models: [],
  media: {},
  data: {
    slug, industries: [slug], categories: tile.categories,
    cover: tile.cover, banner: tile.cover,
    country: '', type: '', date: '', quantity: '', gallery: [], related: [],
    languages: Object.fromEntries(portalLocales.map(lang => {
      const [summary] = solutionCopy[slug]![lang]
      return [lang, { title: tile.names[lang], summary, description: summary, seo: '', overrides: {}, blocks: {} }]
    })),
  },
}))

export function solutionList(slug: string, industry?: string): Stories {
  const key = slug || industry
  const items = key ? solutions.filter(s => s.code === key) : solutions
  return { items, total: items.length, filters: {}, industries: [] }
}
