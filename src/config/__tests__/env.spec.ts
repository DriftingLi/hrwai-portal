import { describe, expect, it } from 'vitest'
import { parseBuildEnv } from '../env'

const base = { PORTAL_SITE_URL: 'https://hrwai.cn/' }

describe('parseBuildEnv', () => {
  it('requires PORTAL_SITE_URL and normalizes it to the www canonical base', () => {
    expect(() => parseBuildEnv({})).toThrow(/PORTAL_SITE_URL/)
    const env = parseBuildEnv({ ...base, PORTAL_SNAPSHOT_MODE: 'fixture' })
    expect(env.siteUrl).toBe('https://www.hrwai.cn')
    expect(env.trainingUrl).toBe('https://training.gdyidao.cn')
    expect(env.icp).toBe('粤ICP备2026161235号-1')
    expect(env.baiduVerification).toBe('')
    expect(env.snapshotMode).toBe('fixture')
    expect(env.apiBase).toBe('')
  })

  it('defaults to API snapshot mode and requires a valid PORTAL_API_BASE there', () => {
    expect(() => parseBuildEnv({ ...base })).toThrow(/PORTAL_API_BASE/)
    const env = parseBuildEnv({ ...base, PORTAL_API_BASE: 'https://api.example.com/' })
    expect(env.snapshotMode).toBe('api')
    expect(env.apiBase).toBe('https://api.example.com')
    expect(env.mediaBase).toBe('')
  })

  it('applies optional overrides and rejects invalid values', () => {
    const env = parseBuildEnv({
      ...base,
      PORTAL_SNAPSHOT_MODE: 'fixture',
      PORTAL_MEDIA_BASE: 'https://cdn.example.com/',
      PORTAL_TRAINING_URL: 'https://training.example.com/',
      PORTAL_ICP: '',
      PORTAL_BAIDU_VERIFICATION: 'verify-token',
      PORTAL_SNAPSHOT_TIMEOUT_MS: '2500'
    })
    expect(env.mediaBase).toBe('https://cdn.example.com')
    expect(env.trainingUrl).toBe('https://training.example.com')
    expect(env.icp).toBe('')
    expect(env.baiduVerification).toBe('verify-token')
    expect(env.timeoutMs).toBe(2500)
    expect(() => parseBuildEnv({ ...base, PORTAL_SNAPSHOT_MODE: 'other' })).toThrow(/PORTAL_SNAPSHOT_MODE/)
    expect(() => parseBuildEnv({ ...base, PORTAL_API_BASE: 'ftp://api.example.com' })).toThrow(/PORTAL_API_BASE/)
    expect(() => parseBuildEnv({ ...base, PORTAL_SNAPSHOT_MODE: 'fixture', PORTAL_MEDIA_BASE: '/relative' })).toThrow(/PORTAL_MEDIA_BASE/)
    expect(() => parseBuildEnv({ ...base, PORTAL_SNAPSHOT_MODE: 'fixture', PORTAL_SNAPSHOT_TIMEOUT_MS: '0' })).toThrow(/PORTAL_SNAPSHOT_TIMEOUT_MS/)
    expect(() => parseBuildEnv({ PORTAL_SITE_URL: 'not-a-url' })).toThrow(/PORTAL_SITE_URL/)
  })
})
