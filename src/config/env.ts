// 官网 Astro 构建的环境变量契约（不使用 NUXT_* 前缀）。
import { buildSiteUrl } from '../seo/site-url'

export type SnapshotMode = 'fixture' | 'api'

export interface PortalBuildConfig {
  snapshotMode: SnapshotMode
  /** canonical 使用的站点基址：绝对地址、www 归一、无尾斜杠 */
  siteUrl: string
  trainingUrl: string
  icp: string
  baiduVerification: string
  /** 公开后端基址（api 模式必填；fixture 模式可空） */
  apiBase: string
  /** 后端 /static、/uploads 等媒体路径的公开 CDN/回源基址（可选） */
  mediaBase: string
  timeoutMs: number
}

export type PortalEnv = Record<string, string | undefined>

function absoluteBase(raw: string | undefined, name: string): string {
  const value = (raw ?? '').trim()
  if (!value) return ''
  let url: URL
  try {
    url = new URL(value)
  } catch {
    throw new Error(`[portal] ${name} 必须是绝对 http(s) URL：收到 ${JSON.stringify(value)}`)
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new Error(`[portal] ${name} 必须是绝对 http(s) URL：收到 ${JSON.stringify(value)}`)
  }
  return value.replace(/\/+$/, '')
}

export function parseBuildEnv(env: PortalEnv): PortalBuildConfig {
  const rawMode = (env.PORTAL_SNAPSHOT_MODE ?? '').trim() || 'api'
  if (rawMode !== 'fixture' && rawMode !== 'api') {
    throw new Error('[portal] PORTAL_SNAPSHOT_MODE 只能是 fixture 或 api')
  }
  const snapshotMode: SnapshotMode = rawMode

  const rawSite = (env.PORTAL_SITE_URL ?? '').trim()
  if (!rawSite) {
    throw new Error('[portal] 构建缺少 PORTAL_SITE_URL：canonical / sitemap 无法生成绝对地址。请设置（如 https://www.hrwai.cn）后重试。')
  }
  const siteBase = absoluteBase(rawSite, 'PORTAL_SITE_URL')
  if (!siteBase) throw new Error('[portal] 构建缺少 PORTAL_SITE_URL')
  const siteUrl = buildSiteUrl('/', siteBase).replace(/\/+$/, '')

  const apiBase = absoluteBase(env.PORTAL_API_BASE, 'PORTAL_API_BASE')
  if (snapshotMode === 'api' && !apiBase) {
    throw new Error('[portal] API 快照模式缺少 PORTAL_API_BASE：请设置公开后端基址，或显式使用 PORTAL_SNAPSHOT_MODE=fixture（仅 CI/本地）。')
  }
  const mediaBase = absoluteBase(env.PORTAL_MEDIA_BASE, 'PORTAL_MEDIA_BASE')

  const trainingRaw = (env.PORTAL_TRAINING_URL ?? '').trim() || 'https://training.gdyidao.cn'
  const trainingUrl = absoluteBase(trainingRaw, 'PORTAL_TRAINING_URL')

  const rawTimeout = (env.PORTAL_SNAPSHOT_TIMEOUT_MS ?? '').trim()
  const timeoutMs = rawTimeout ? Number(rawTimeout) : 8000
  if (!Number.isInteger(timeoutMs) || timeoutMs <= 0) {
    throw new Error('[portal] PORTAL_SNAPSHOT_TIMEOUT_MS 必须是正整数（毫秒）')
  }

  return {
    snapshotMode,
    siteUrl,
    trainingUrl,
    icp: env.PORTAL_ICP === undefined ? '粤ICP备2026161235号-1' : env.PORTAL_ICP,
    baiduVerification: (env.PORTAL_BAIDU_VERIFICATION ?? '').trim(),
    apiBase,
    mediaBase,
    timeoutMs
  }
}
