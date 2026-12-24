// 把后端返回的相对媒体路径解析为静态站可直接访问的绝对地址。
// 官网不代理 /static、/api 媒体：构建期把产品/文章/Word 媒体指向公开后端或 CDN。
import { buildSiteUrl } from '../seo/site-url'

export interface MediaBases {
  apiBase?: string
  mediaBase?: string
}

function trimBase(base?: string) {
  return (base ?? '').trim().replace(/\/+$/, '')
}

export function resolveMediaUrl(raw: string | null | undefined, bases: MediaBases = {}): string {
  const value = (raw ?? '').trim()
  if (!value) return ''
  if (/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(value)) return value
  if (value.startsWith('/api/')) {
    const base = trimBase(bases.apiBase)
    return base ? base + value : value
  }
  if (value.startsWith('/static/') || value.startsWith('/uploads/') || value.startsWith('/media/')) {
    const base = trimBase(bases.mediaBase) || trimBase(bases.apiBase)
    return base ? base + value : value
  }
  return value
}

/** 重写已渲染 HTML 中指向后端媒体的 src/href；站内链接与 /images、/fonts 等静态资源保持不动。 */
export function resolveHtmlMediaUrls(html: string, bases: MediaBases = {}): string {
  return html.replace(/\b(src|href)=(["'])(\/(?:static|api|uploads|media)\/[^"']*)\2/gi, (match, attr: string, quote: string, path: string) => {
    const resolved = resolveMediaUrl(path, bases)
    return resolved === path ? match : `${attr}=${quote}${resolved}${quote}`
  })
}

/** 案例素材（/api/portal/media/{id}/{variant}）的直接媒体地址。 */
export function mediaAssetUrl(id: string, variant: string, bases: MediaBases = {}): string {
  const path = '/api/portal/media/' + encodeURIComponent(id) + '/' + encodeURIComponent(variant)
  return resolveMediaUrl(path, bases)
}

/** 站内相对资源转绝对 URL；绝对 URL 原样返回。 */
export function toAbsoluteUrl(url: string | null | undefined, siteUrl: string): string {
  const value = (url ?? '').trim()
  if (!value) return ''
  if (/^[a-z][a-z0-9+.-]*:/i.test(value)) return value
  if (value.startsWith('//')) return 'https:' + value
  return buildSiteUrl(value.startsWith('/') ? value : '/' + value, siteUrl)
}
