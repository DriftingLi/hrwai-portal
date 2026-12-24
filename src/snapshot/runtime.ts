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

const contextCache = new Map<string, Promise<PortalContext>>()

let nextDepRef = 0
const depRefs = new WeakMap<object, number>()

function dependencyToken(value: unknown): unknown {
  if (value === null || value === undefined) return null
  if (typeof value === 'object' || typeof value === 'function') {
    const ref = value as object
    let id = depRefs.get(ref)
    if (id === undefined) {
      id = ++nextDepRef
      depRefs.set(ref, id)
    }
    return 'ref:' + id
  }
  return typeof value + ':' + String(value)
}

function contextCacheKey(env: PortalEnv, deps: PortalContextDeps): string {
  return JSON.stringify({
    // 记录传入 env 的全部键（排序）：新增/变化的变量都不会误用旧上下文。
    env: Object.keys(env).sort().map(name => [name, env[name] ?? null]),
    // fetch 按引用标识；generatedAt / concurrency 等标量按值区分。
    deps: Object.keys(deps).sort().map(name => [name, dependencyToken((deps as Record<string, unknown>)[name])])
  })
}

/** 同一次 Astro 构建内按完整 env + 依赖共享一份快照；失败不会被缓存成成功结果。 */
export function loadPortalContext(env: PortalEnv = process.env, deps: PortalContextDeps = {}): Promise<PortalContext> {
  const key = contextCacheKey(env, deps)
  let pending = contextCache.get(key)
  if (!pending) {
    pending = createPortalContext(env, deps)
    contextCache.set(key, pending)
    pending.catch(() => { contextCache.delete(key) })
  }
  return pending
}
