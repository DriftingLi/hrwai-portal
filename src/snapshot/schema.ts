// 构建快照的运行时 Zod 契约：字段形状对齐后端公开接口（portal-backstage），
// 缺字段、错误类型、空必需集合都会在构建阶段抛错。
import { z } from 'zod'

export const portalLocaleSchema = z.enum(['zh', 'en', 'ru'])

const localizedTextSchema = z.object({
  zh: z.string().min(1),
  en: z.string().min(1),
  ru: z.string().min(1)
})

export interface SnapshotRichNode {
  type: string
  text?: string
  attrs?: Record<string, number>
  marks?: { type: string }[]
  content?: SnapshotRichNode[]
}

export const richNodeSchema: z.ZodType<SnapshotRichNode> = z.lazy(() => z.object({
  type: z.string().min(1),
  text: z.string().optional(),
  attrs: z.record(z.string(), z.number()).optional(),
  marks: z.array(z.object({ type: z.string() })).optional(),
  content: z.array(richNodeSchema).optional()
}))

export const richDocumentSchema = z.object({
  type: z.string().min(1),
  content: z.array(richNodeSchema)
})

const optionalRichDocument = richDocumentSchema.nullable().optional().transform(value => value ?? undefined)
const optionalRichRecord = z.record(z.string(), richDocumentSchema.nullable()).optional().transform(value => {
  if (!value) return undefined
  const entries = Object.entries(value).filter(([, doc]) => doc != null)
  return entries.length ? Object.fromEntries(entries) as Record<string, z.infer<typeof richDocumentSchema>> : undefined
})

/** 产品公开形状（列表与详情共用；详情额外带富文本/详情图）。 */
export const productSchema = z.object({
  id: z.string().regex(/^[a-z0-9][a-z0-9_-]{0,63}$/, 'invalid product id'),
  category: z.string().min(1),
  name: localizedTextSchema,
  model: z.string().optional().default(''),
  model_i18n: z.record(z.string(), z.string()).nullable().optional().transform(value => value ?? ({})),
  description: z.string().optional().default(''),
  description_i18n: z.record(z.string(), z.string()).nullable().optional().transform(value => value ?? undefined),
  description_rich: optionalRichDocument,
  description_rich_i18n: optionalRichRecord,
  image: z.string().min(1),
  images: z.array(z.string()).optional(),
  detail_images: z.record(z.string(), z.array(z.string())).optional()
})

export const featuredArticleSchema = z.object({
  content_id: z.number().int().positive(),
  title: z.string().min(1),
  summary: z.string(),
  cover_image: z.string(),
  category: z.string().min(1),
  category_label: z.string(),
  language: portalLocaleSchema,
  source: z.string(),
  status: z.number().int(),
  view_count: z.number().int().nonnegative(),
  sort_order: z.number().int(),
  created_at: z.string(),
  updated_at: z.string(),
  published_at: z.string().nullable().optional(),
  content: z.string().optional().default(''),
  content_type: z.string().optional().default(''),
  docx_url: z.string().optional().default('')
}).superRefine((article, ctx) => {
  if (article.content_type === 'docx' && !article.docx_url.trim()) {
    ctx.addIssue({ code: 'custom', path: ['docx_url'], message: 'docx article requires docx_url' })
  }
})

export const featuredListResponseSchema = z.object({
  items: z.array(featuredArticleSchema),
  page: z.number().int().positive(),
  pages: z.number().int().nonnegative(),
  total: z.number().int().nonnegative()
})

export const previewSchema = z.object({
  video: z.boolean(),
  duration: z.number().nonnegative(),
  focus: z.number()
})

export const blockSchema = z.object({
  id: z.string().min(1),
  type: z.string().min(1),
  layout: z.string().optional().default(''),
  media: z.array(z.string()).optional().default([])
})

export const showcaseTextSchema = z.object({
  caption: z.string().optional().default(''),
  doc: richDocumentSchema.nullable().optional().transform(value => value ?? undefined)
})

export const showcaseLanguageSchema = z.object({
  title: z.string().optional().default(''),
  summary: z.string().optional().default(''),
  description: z.string().optional().default(''),
  seo: z.string().optional().default(''),
  overrides: z.record(z.string(), z.string()).nullable().optional().transform(value => value ?? ({})),
  blocks: z.record(z.string(), showcaseTextSchema).nullable().optional().transform(value => value ?? {})
})

export const showcaseContentSchema = z.object({
  slug: z.string().min(1),
  type: z.string().optional().default(''),
  cover: z.string().optional().default(''),
  banner: z.string().optional().default(''),
  country: z.string().optional().default(''),
  quantity: z.string().optional().default(''),
  date: z.string().optional().default(''),
  gallery: z.array(z.string()).nullable().optional().transform(value => value ?? []),
  categories: z.array(z.string()).nullable().optional().transform(value => value ?? []),
  industries: z.array(z.string()).nullable().optional().transform(value => value ?? []),
  related: z.array(z.string()).nullable().optional().transform(value => value ?? []),
  products: z.array(z.string()).nullable().optional().transform(value => value ?? []),
  buyback: z.boolean().optional(),
  featured: z.boolean().optional().default(false),
  rank: z.number().optional().default(0),
  blocks: z.array(blockSchema).nullable().optional().transform(value => value ?? []),
  languages: z.record(z.string(), showcaseLanguageSchema).nullable().optional().transform(value => value ?? {})
}).superRefine((content, ctx) => {
  if (!content.languages.zh || !content.languages.zh.title.trim()) {
    ctx.addIssue({ code: 'custom', path: ['languages', 'zh', 'title'], message: 'zh showcase title is required' })
  }
})

export const caseStorySchema = z.object({
  code: z.string().min(1),
  kind: z.string().min(1),
  publishedAt: z.string().optional().default(''),
  data: showcaseContentSchema,
  models: z.array(productSchema).optional().default([]),
  media: z.record(z.string(), previewSchema).optional().default({})
})

export const industrySchema = z.object({
  id: z.string().min(1),
  names: z.record(z.string(), z.string()),
  cover: z.string().optional().default(''),
  enabled: z.boolean().optional().default(true),
  icon: z.string().optional().default(''),
  rank: z.number().optional().default(0),
  version: z.number().optional().default(1)
})

export const caseCollectionSchema = z.object({
  items: z.array(caseStorySchema),
  industries: z.array(industrySchema),
  total: z.number().int().nonnegative(),
  filters: z.record(z.string(), z.array(z.string()))
})

export const portalSnapshotSchema = z.object({
  version: z.literal(1),
  generatedAt: z.string().min(1),
  source: z.enum(['fixture', 'api']),
  products: z.array(productSchema),
  featured: z.object({
    zh: z.array(featuredArticleSchema),
    en: z.array(featuredArticleSchema),
    ru: z.array(featuredArticleSchema)
  }),
  cases: z.object({
    items: z.array(caseStorySchema),
    filters: z.record(z.string(), z.array(z.string())),
    industries: z.array(industrySchema)
  })
})

export type RawPortalSnapshot = z.infer<typeof portalSnapshotSchema>
export type RawProduct = z.infer<typeof productSchema>
export type RawFeaturedArticle = z.infer<typeof featuredArticleSchema>
export type RawCaseStory = z.infer<typeof caseStorySchema>
export type RawShowcaseContent = z.infer<typeof showcaseContentSchema>
export type RawShowcaseLanguage = z.infer<typeof showcaseLanguageSchema>
export type RawIndustry = z.infer<typeof industrySchema>
export type RawCaseCollection = z.infer<typeof caseCollectionSchema>