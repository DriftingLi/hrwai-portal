import { describe, expect, it, vi } from 'vitest'
import inquiriesHandler, { onRequest as onInquiry } from '../../../../edge-functions/api/portal/inquiries'
import viewHandler, { onRequest as onView } from '../../../../edge-functions/api/featured-content/[id]/view'

const ORIGIN = 'https://www.hrwai.cn'
const BASE = 'https://api.example.test'
const ENV = { PORTAL_API_BASE: BASE, PORTAL_API_ORIGIN_TOKEN: 'env-token' }

describe('edge function entry files', () => {
  it('export named and default onRequest and delegate to the pure handlers with the platform env', async () => {
    expect(onInquiry).toBe(inquiriesHandler)
    expect(onView).toBe(viewHandler)
    const calls: Array<{ url: string; method: string | undefined; token: string | undefined }> = []
    vi.stubGlobal('fetch', async (input: string | URL | Request, init: RequestInit = {}) => {
      const headers = (init.headers ?? {}) as Record<string, string>
      calls.push({ url: String(input), method: init.method, token: headers['x-origin-token'] })
      return new Response('{"code":200,"message":"ok"}', { status: 200, headers: { 'content-type': 'application/json' } })
    })
    try {
      const inquiry = await inquiriesHandler({
        request: new Request(ORIGIN + '/api/portal/inquiries', {
          method: 'POST',
          headers: { Origin: ORIGIN, 'Content-Type': 'application/json', 'X-Origin-Token': 'forged' },
          body: '{"name":"Alice","message":"hello"}'
        }),
        env: ENV
      })
      expect(inquiry.status).toBe(200)
      expect(inquiry.headers.get('cache-control')).toBe('no-store')
      expect(await inquiry.text()).toBe('{"code":200,"message":"ok"}')

      const view = await onView({
        request: new Request(ORIGIN + '/api/featured-content/7/view', { method: 'POST' }),
        env: ENV
      })
      expect(view.status).toBe(200)
      expect(view.headers.get('cache-control')).toBe('no-store')

      expect(calls).toEqual([
        { url: BASE + '/api/portal/inquiries', method: 'POST', token: 'env-token' },
        { url: BASE + '/api/featured-content/7/view', method: 'POST', token: 'env-token' }
      ])
    } finally {
      vi.unstubAllGlobals()
    }
  })
})
