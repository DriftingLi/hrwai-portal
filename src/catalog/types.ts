import type { PortalLocale } from '../i18n/locale'

/** ProseMirror/TipTap 文档节点（产品富文本简介使用）。 */
export interface RichNode {
  type: string
  text?: string
  attrs?: Record<string, number>
  marks?: { type: string }[]
  content?: RichNode[]
}

/** 后端富文本文档根节点：{ type: 'doc', content: RichNode[] }。 */
export interface RichDocument {
  type: string
  content: RichNode[]
}

/** 官网已上架产品（公开接口 `PublicProduct` 的领域形状）。 */
export interface PortalProduct {
  id: string
  category: string
  name: Record<PortalLocale, string>
  model?: string
  model_i18n?: Partial<Record<PortalLocale, string>>
  description?: string
  description_i18n?: Partial<Record<PortalLocale, string>>
  description_rich?: RichDocument
  description_rich_i18n?: Partial<Record<PortalLocale, RichDocument>>
  image: string
  images?: string[]
  detail_images?: Partial<Record<PortalLocale | 'common', string[]>>
}

export type ProductDetail = PortalProduct
