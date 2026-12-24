// 精选内容公开接口客户端（门户唯一数据访问 seam）。
// 纯规则与类型在 src/content/featured.ts，Nuxt 侧保留旧路径的再导出；Astro 侧直接显式引用 src 模块。
import { $fetch } from 'ofetch'
import type { FeaturedContent, FeaturedDetail, FeaturedListParams, FeaturedPage } from '../src/content/featured'

export {
  categoryLabel,
  featuredArticleCategoryLabel,
  featuredArticlePath,
  featuredCategoryKeys,
  featuredCategoryLabels,
  featuredCategoryOptions,
  isHiddenFeaturedCategory
} from '../src/content/featured'
export type {
  FeaturedArticleRef,
  FeaturedContent,
  FeaturedDetail,
  FeaturedListParams,
  FeaturedNav,
  FeaturedPage
} from '../src/content/featured'


/** 后端统一响应包装：{ code, message, data } */
export interface Wrapped<T> {
  code: number
  message: string
  data: T
}

/** 解包后端统一响应结构（code=200 成功） */
async function unwrap<T>(promise: Promise<Wrapped<T>>): Promise<T> {
  const res = await promise
  if (res.code !== 200 || res.data == null) throw new Error('Featured content request failed')
  return res.data
}

/**
 * baseURL 说明：
 * 客户端默认相对路径（同源 /api，走代理中间件）；SSR 端需显式传入请求 origin
 * （相对路径无法在 SSR fetch 中解析），由 useFeaturedApi composable 绑定。
 */
export const featuredApi = {
  /** 公开列表（仅已发布） */
  getPublicList(params: FeaturedListParams = {}, baseURL?: string) {
    return unwrap(
      $fetch<Wrapped<FeaturedPage>>('/api/featured-contents', {
        query: params,
        timeout: 4000,
        retry: 0,
        ...(baseURL ? { baseURL } : {})
      })
    )
  },

  /**
   * 公开详情。
   * noView=true（SSR/爬虫路径）时带 no_view=1，后端不计阅读量；
   * 真实浏览器请调用 incrementView 计数。
   */
  getPublicDetail(id: number, noView = true, baseURL?: string) {
    return unwrap(
      $fetch<Wrapped<FeaturedDetail>>(`/api/featured-content/${id}`, {
        query: noView ? { no_view: 1 } : undefined,
        // 与列表一致：详情走 SSR 关键路径，后端挂起时不能无限等待（票 #67）。
        timeout: 4000,
        retry: 0,
        ...(baseURL ? { baseURL } : {})
      })
    )
  },

  /** 客户端阅读量计数（hydration 后由真实浏览器调用） */
  incrementView(id: number, baseURL?: string) {
    return unwrap(
      $fetch<Wrapped<{ content_id: number; view_count: number }>>(
        `/api/featured-content/${id}/view`,
        { method: 'POST', ...(baseURL ? { baseURL } : {}) }
      )
    )
  }
}
