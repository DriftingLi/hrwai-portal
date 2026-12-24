import { describe, expect, it } from 'vitest'
import { createPortalContext, loadPortalContext } from '../runtime'

describe('portal runtime context', () => {
  it('builds a fixture context without any API base or network', async () => {
    const context = await createPortalContext({ PORTAL_SITE_URL: 'https://www.hrwai.cn', PORTAL_SNAPSHOT_MODE: 'fixture' })
    expect(context.config.siteUrl).toBe('https://www.hrwai.cn')
    expect(context.config.snapshotMode).toBe('fixture')
    expect(context.snapshot.source).toBe('fixture')
    expect(context.snapshot.products.length).toBeGreaterThan(0)
  })

  it('caches fixture contexts by environment and rejects invalid configuration', async () => {
    const env = { PORTAL_SITE_URL: 'https://fixture.example.com', PORTAL_SNAPSHOT_MODE: 'fixture' }
    const first = await loadPortalContext(env)
    const second = await loadPortalContext(env)
    expect(second).toBe(first)
    await expect(loadPortalContext({ PORTAL_SITE_URL: 'https://fixture.example.com' })).rejects.toThrow(/PORTAL_API_BASE/)
  })

  it('keys cached contexts by every env entry and by fetch/generatedAt/concurrency dependencies', async () => {
    const base = { PORTAL_SITE_URL: 'https://www.hrwai.cn', PORTAL_SNAPSHOT_MODE: 'fixture' }
    const first = await loadPortalContext(base, { generatedAt: '2026-01-01T00:00:00.000Z' })
    expect(await loadPortalContext(base, { generatedAt: '2026-01-01T00:00:00.000Z' })).toBe(first)
    const otherGeneratedAt = await loadPortalContext(base, { generatedAt: '2026-01-02T00:00:00.000Z' })
    expect(otherGeneratedAt).not.toBe(first)

    const fetchA = async () => { throw new Error('unused in fixture mode') }
    const fetchB = async () => { throw new Error('unused in fixture mode') }
    const withA = await loadPortalContext(base, { fetch: fetchA, generatedAt: 'fixed', concurrency: 2 })
    const withB = await loadPortalContext(base, { fetch: fetchB, generatedAt: 'fixed', concurrency: 2 })
    const withC = await loadPortalContext(base, { fetch: fetchA, generatedAt: 'fixed', concurrency: 3 })
    expect(withA).not.toBe(withB)
    expect(withA).not.toBe(withC)
    expect(await loadPortalContext(base, { fetch: fetchA, generatedAt: 'fixed', concurrency: 2 })).toBe(withA)

    const icpOne = await loadPortalContext({ ...base, PORTAL_ICP: 'one' })
    const icpTwo = await loadPortalContext({ ...base, PORTAL_ICP: 'two' })
    expect(icpOne.config.icp).toBe('one')
    expect(icpTwo.config.icp).toBe('two')
    expect(icpTwo).not.toBe(icpOne)

    const extraOne = await loadPortalContext({ ...base, PORTAL_EXTRA_KEY: '1' })
    const extraTwo = await loadPortalContext({ ...base, PORTAL_EXTRA_KEY: '2' })
    expect(extraTwo).not.toBe(extraOne)
  })
})
