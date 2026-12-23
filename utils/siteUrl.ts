/**
 * 跨模块跳转 URL 构建（纯函数，便于单测）。
 * 功能服务基址与门户自身域名分开配置——门户换域名后功能服务（training.）
 * 可能仍留在原域。
 */
/**
 * 把「服务基址 + 路径」拼成绝对 URL。
 *
 * 基址不带尾斜杠；path 传 '/' 时保留尾斜杠（与站点根一致），其余直接拼。
 */
export function buildServiceUrl(base: string, path: string): string {
  const root = (base || '').replace(/\/+$/, '')
  const sub = path.startsWith('/') ? path : `/${path}`
  if (!root) return sub
  return sub === '/' ? `${root}/` : `${root}${sub}`
}

/**
 * 站点自身 URL（canonical/OG 用）。
 * canonical 统一 www 固定版（SEO 决策）：非 www 站点地址自动补 www 前缀；
 * IP / localhost / 单段主机名不补。未配置时返回相对路径。
 */
export function buildSiteUrl(path: string, siteBase: string): string {
  if (!siteBase) return path
  const joined = path.startsWith('/') ? path : '/' + path
  return `${normalizeWww(siteBase).replace(/\/$/, '')}${joined}`
}

export function toAbsoluteUrl(path: string, origin: string): string {
  return new URL(path, origin).href
}

function normalizeWww(base: string): string {
  const m = base.match(/^(https?:\/\/)([^/]+)/)
  if (!m) return base
  const host = m[2]!
  if (host.startsWith('www.')) return base
  if (!host.includes('.') || /^\d+\.\d+\.\d+\.\d+$/.test(host)) return base
  return `${m[1]}www.${host}`
}
