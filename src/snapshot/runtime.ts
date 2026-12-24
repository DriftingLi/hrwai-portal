// Astro 构建期入口：读取环境变量、加载并缓存门户构建上下文。
import { parseBuildEnv, type PortalBuildConfig, type PortalEnv } from '../config/env'
import { loadSnapshotFromApi, type FetchLike } from './api-loader'
import { loadFixtureSnapshot } from './fixture'
import type { PortalSnapshot } from './normalize'

export interface PortalContext {
  config: PortalBuildConfig
  snapshot: PortalSnapshot
}

export interface PortalContextDeps {
  fetch?: FetchLike
  generatedAt?: string
  concurrency?: number
}

export async function createPortalContext(env: PortalEnv, deps: PortalContextDeps = {}): Promise<PortalContext> {
  const config = parseBuildEnv(env)
  const snapshot = config.snapshotMode === 'fixture'
    ? loadFixtureSnapshot(config)
    : await loadSnapshotFromApi(config, deps)
  return { config, snapshot }
}

const ENV_KEYS = [
  'PORTAL_SITE_URL', 'PORTAL_SNAPSHOT_MODE', 'PORTAL_API_BASE', 'PORTAL_MEDIA_BASE',
  'PORTAL_TRAINING_URL', 'PORTAL_ICP', 'PORTAL_BAIDU_VERIFICATION', 'PORTAL_SNAPSHOT_TIMEOUT_MS'
] as const
const contextCache = new Map<string, Promise<PortalContext>>()

/** 同一次 Astro 构建内共享一份快照；失败不会被缓存成成功结果。 */
export function loadPortalContext(env: PortalEnv = process.env, deps: PortalContextDeps = {}): Promise<PortalContext> {
  const key = JSON.stringify(ENV_KEYS.map(name => env[name] ?? null))
  let pending = contextCache.get(key)
  if (!pending) {
    pending = createPortalContext(env, deps)
    contextCache.set(key, pending)
    pending.catch(() => { contextCache.delete(key) })
  }
  return pending
}
