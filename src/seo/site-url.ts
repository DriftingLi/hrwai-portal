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

function normalizeWww(base: string): string {
  const m = base.match(/^(https?:\/\/)([^/]+)/)
  if (!m) return base
  const host = m[2]!
  if (host.startsWith('www.')) return base
  if (!host.includes('.') || /^\d+\.\d+\.\d+\.\d+$/.test(host)) return base
  return `${m[1]}www.${host}`
}
