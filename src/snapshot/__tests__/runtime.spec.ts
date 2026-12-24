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
})
