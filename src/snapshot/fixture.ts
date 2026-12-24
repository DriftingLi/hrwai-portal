// 固定 fixture 快照（CI / 本地构建用）：不访问真实后端，但仍走完整 Zod 校验与归一流程。
import type { PortalBuildConfig } from '../config/env'
import rawFixture from './fixtures/portal-snapshot.json'
import { normalizeSnapshot, type PortalSnapshot } from './normalize'

export function loadFixtureSnapshot(config: PortalBuildConfig): PortalSnapshot {
  return normalizeSnapshot(rawFixture, config)
}

export function fixtureSnapshotRaw(): unknown {
  return structuredClone(rawFixture)
}
