import { describe, expect, it, vi } from 'vitest'
import {
  DEFAULT_UPSTREAM_TIMEOUT_MS,
  MAX_INQUIRY_BODY_BYTES,
  handleInquiry,
  handleViewCount
} from '../../../../edge-functions/_lib/portal-proxy'

const BASE = 'https://api.example.test'
const TOKEN = 'env-origin-token-secret'
const ORIGIN = 'https://www.hrwai.cn'
const INQUIRY_URL = ORIGIN + '/api/portal/inquiries'

interface CapturedCall {
  url: string
  init: RequestInit
  headers: Record<string, string>
  bodyText: string | undefined
}

function headerRecord(input: RequestInit['headers']): Record<string, string> {
  if (!input) return {}
  if (Array.isArray(input)) return Object.fromEntries(input.map(([key, value]) => [key.toLowerCase(), value]))
  if (typeof (input as { forEach?: unknown }).forEach === 'function') {
    const out: Record<string, string> = {}
    ;(input as { forEach: (cb: (value: string, key: string) => void) => void }).forEach((value, key) => { out[key.toLowerCase()] = value })
    return out
  }
  return Object.fromEntries(Object.entries(input as Record<string, string>).map(([key, value]) => [key.toLowerCase(), value]))
}

function fakeFetch(responder: (url: string, init: RequestInit) => Response | Promise<Response>) {
  const calls: CapturedCall[] = []
  const fetch = async (input: string | URL | Request, init: RequestInit = {}) => {
    const url = String(input)
    const headers = headerRecord(init.headers)
    let bodyText: string | undefined
    if (typeof init.body === 'string') bodyText = init.body
    else if (init.body instanceof Uint8Array) bodyText = new TextDecoder().decode(init.body)
    else if (init.body instanceof ArrayBuffer) bodyText = new TextDecoder().decode(new Uint8Array(init.body))
    calls.push({ url, init, headers, bodyText })
    return responder(url, init)
  }
  return { fetch, calls }
}

function jsonResponse(body: string, status = 200, headers: Record<string, string> = {}) {
  return new Response(body, { status, headers: { 'content-type': 'application/json; charset=utf-8', ...headers } })
}

function inquiryRequest(bodyText: string, options: {
  url?: string
  method?: string
  headers?: Record<string, string | null>
  body?: BodyInit | null
} = {}) {
  const headers: Record<string, string> = {
    Origin: ORIGIN,
    'Content-Type': 'application/json; charset=utf-8'
  }
  for (const [key, value] of Object.entries(options.headers ?? {})) {
    for (const existing of Object.keys(headers)) {
      if (existing.toLowerCase() === key.toLowerCase()) delete headers[existing]
    }
    if (value !== null) headers[key] = value
  }
  return new Request(options.url ?? INQUIRY_URL, {
    method: options.method ?? 'POST',
    headers,
    ...(options.method && options.method !== 'POST' ? {} : { body: options.body === undefined ? bodyText : options.body })
  })
}

const VALID_BODY = JSON.stringify({ name: 'Alice', contact: 'alice@example.com', country: 'US', message: 'Need a forklift quote' })

function env(overrides: Record<string, string | undefined> = {}) {
  return { PORTAL_API_BASE: BASE + '/', PORTAL_API_ORIGIN_TOKEN: TOKEN, ...overrides }
}

describe('POST /api/portal/inquiries edge handler', () => {
  it('forwards same-origin JSON to the fixed backend path with the env token and preserves status/body', async () => {
    const upstreamBody = JSON.stringify({ code: 200, message: 'ok', data: { sent: true } })
    const upstream = fakeFetch(() => jsonResponse(upstreamBody, 200, { 'Cache-Control': 'public, max-age=600', 'X-Upstream': 'leak' }))
    const request = inquiryRequest(VALID_BODY, { headers: { Cookie: 'portal_locale=zh; session=secret', Authorization: 'Bearer browser', 'X-Custom': 'drop-me' } })
    const response = await handleInquiry({ request, env: env() }, { fetch: upstream.fetch })
    expect(response.status).toBe(200)
    expect(await response.text()).toBe(upstreamBody)
    expect(response.headers.get('cache-control')).toBe('no-store')
    expect(response.headers.get('content-type')).toContain('application/json')
    expect(response.headers.get('x-upstream')).toBeNull()
    expect(upstream.calls).toHaveLength(1)
    const call = upstream.calls[0]!
    expect(call.url).toBe(BASE + '/api/portal/inquiries')
    expect(call.init.method).toBe('POST')
    expect(call.bodyText).toBe(VALID_BODY)
    expect(call.headers['x-origin-token']).toBe(TOKEN)
    expect(call.headers['content-type']).toBe('application/json')
    expect(call.headers.cookie).toBeUndefined()
    expect(call.headers.authorization).toBeUndefined()
    expect(call.headers['x-custom']).toBeUndefined()
    expect(call.init.redirect).toBe('manual')
  })

  it('ignores a client-forged X-Origin-Token and only injects the deployment env token', async () => {
    const upstream = fakeFetch(() => jsonResponse('{"code":200,"data":{"sent":true}}'))
    const request = inquiryRequest(VALID_BODY, {
      headers: { 'X-Origin-Token': 'forged-by-browser', 'x-origin-token': 'forged-again' }
    })
    const response = await handleInquiry({ request, env: env() }, { fetch: upstream.fetch })
    expect(response.status).toBe(200)
    expect(upstream.calls).toHaveLength(1)
    expect(upstream.calls[0]!.headers['x-origin-token']).toBe(TOKEN)
    expect(JSON.stringify(upstream.calls[0]!.headers)).not.toContain('forged')
  })

  it('normalizes surrounding whitespace and trailing slashes in runtime base/token env values', async () => {
    const upstream = fakeFetch(() => jsonResponse('{"code":200,"data":{"sent":true}}'))
    const response = await handleInquiry({
      request: inquiryRequest(VALID_BODY),
      env: { PORTAL_API_BASE: '  https://api.example.test/prefix///  ', PORTAL_API_ORIGIN_TOKEN: '  ' + TOKEN + '  ' }
    }, { fetch: upstream.fetch })
    expect(response.status).toBe(200)
    expect(upstream.calls).toHaveLength(1)
    expect(upstream.calls[0]!.url).toBe('https://api.example.test/prefix/api/portal/inquiries')
    expect(upstream.calls[0]!.headers['x-origin-token']).toBe(TOKEN)
  })

  it('never answers with a success status when the backend returns 429 or 502', async () => {
    for (const [status, body] of [[429, '{"code":429,"message":"too many"}'], [502, '{"code":502,"message":"bad gateway"}']] as const) {
      const upstream = fakeFetch(() => jsonResponse(body, status, { 'Cache-Control': 'public, max-age=60', 'Retry-After': '60' }))
      const response = await handleInquiry({ request: inquiryRequest(VALID_BODY), env: env() }, { fetch: upstream.fetch })
      expect(response.status).toBe(status)
      expect(await response.text()).toBe(body)
      expect(response.headers.get('cache-control')).toBe('no-store')
      if (status === 429) expect(response.headers.get('retry-after')).toBe('60')
    }
  })

  it('passes backend validation errors through unchanged', async () => {
    const body = '{"code":400,"message":"请输入有效的电子邮箱、WhatsApp 号码或手机号"}'
    const upstream = fakeFetch(() => jsonResponse(body, 400))
    const response = await handleInquiry({ request: inquiryRequest(JSON.stringify({ name: 'A', contact: 'x', message: 'hi' })), env: env() }, { fetch: upstream.fetch })
    expect(response.status).toBe(400)
    expect(await response.text()).toBe(body)
    expect(upstream.calls).toHaveLength(1)
  })

  it('rejects non-POST methods without calling upstream', async () => {
    for (const method of ['GET', 'PUT', 'PATCH', 'DELETE', 'OPTIONS', 'HEAD']) {
      const upstream = fakeFetch(() => jsonResponse('{}'))
      const response = await handleInquiry({ request: inquiryRequest(VALID_BODY, { method, body: null }), env: env() }, { fetch: upstream.fetch })
      expect(response.status).toBe(405)
      expect(response.headers.get('allow')).toBe('POST')
      expect(response.headers.get('cache-control')).toBe('no-store')
      expect(upstream.calls).toHaveLength(0)
    }
  })

  it('only matches the exact /api/portal/inquiries path', async () => {
    for (const path of ['/api/portal/inquiries/', '/api/portal/inquiries/extra', '/api/portal/other', '/api/products', '/api/portal/inquiries.json']) {
      const upstream = fakeFetch(() => jsonResponse('{}'))
      const response = await handleInquiry({ request: inquiryRequest(VALID_BODY, { url: ORIGIN + path }), env: env() }, { fetch: upstream.fetch })
      expect(response.status).toBe(404)
      expect(response.headers.get('cache-control')).toBe('no-store')
      expect(upstream.calls).toHaveLength(0)
    }
  })

  it('rejects cross-origin or cross-site requests and accepts requests without Origin', async () => {
    const crossOrigin = inquiryRequest(VALID_BODY, { headers: { Origin: 'https://evil.example' } })
    let upstream = fakeFetch(() => jsonResponse('{}'))
    let response = await handleInquiry({ request: crossOrigin, env: env() }, { fetch: upstream.fetch })
    expect(response.status).toBe(403)
    expect(upstream.calls).toHaveLength(0)

    const crossSite = inquiryRequest(VALID_BODY, { headers: { 'Sec-Fetch-Site': 'cross-site' } })
    upstream = fakeFetch(() => jsonResponse('{}'))
    response = await handleInquiry({ request: crossSite, env: env() }, { fetch: upstream.fetch })
    expect(response.status).toBe(403)
    expect(upstream.calls).toHaveLength(0)

    const sameSite = inquiryRequest(VALID_BODY, { headers: { 'Sec-Fetch-Site': 'same-origin' } })
    upstream = fakeFetch(() => jsonResponse('{"code":200,"data":{"sent":true}}'))
    response = await handleInquiry({ request: sameSite, env: env() }, { fetch: upstream.fetch })
    expect(response.status).toBe(200)
    expect(upstream.calls).toHaveLength(1)

    const noOriginRequest = new Request(INQUIRY_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: VALID_BODY })
    upstream = fakeFetch(() => jsonResponse('{"code":200,"data":{"sent":true}}'))
    response = await handleInquiry({ request: noOriginRequest, env: env() }, { fetch: upstream.fetch })
    expect(response.status).toBe(200)
    expect(upstream.calls).toHaveLength(1)
  })

  it('requires an application/json content type', async () => {
    for (const contentType of ['text/plain', 'application/x-www-form-urlencoded', 'multipart/form-data; boundary=x', 'application/jsonp', '']) {
      const upstream = fakeFetch(() => jsonResponse('{}'))
      const request = inquiryRequest(VALID_BODY, { headers: { 'Content-Type': contentType === '' ? null : contentType } })
      const response = await handleInquiry({ request, env: env() }, { fetch: upstream.fetch })
      expect(response.status).toBe(415)
      expect(response.headers.get('cache-control')).toBe('no-store')
      expect(upstream.calls).toHaveLength(0)
    }
    const upstream = fakeFetch(() => jsonResponse('{"code":200,"data":{"sent":true}}'))
    const request = inquiryRequest(VALID_BODY, { headers: { 'Content-Type': 'Application/JSON; Charset=UTF-8' } })
    const response = await handleInquiry({ request, env: env() }, { fetch: upstream.fetch })
    expect(response.status).toBe(200)
  })

  it('rejects malformed JSON or non-object JSON without calling upstream', async () => {
    for (const body of ['{"name":', '', 'null', '[]', '"text"', '123', 'true']) {
      const upstream = fakeFetch(() => jsonResponse('{}'))
      const request = inquiryRequest(body)
      const response = await handleInquiry({ request, env: env() }, { fetch: upstream.fetch })
      expect(response.status).toBe(400)
      expect(response.headers.get('cache-control')).toBe('no-store')
      expect(upstream.calls).toHaveLength(0)
    }
  })

  it('accepts a body of exactly the byte limit and rejects one byte more with 413', async () => {
    const prefix = '{"name":"A","message":"'
    const suffix = '"}'
    const exact = prefix + 'x'.repeat(MAX_INQUIRY_BODY_BYTES - prefix.length - suffix.length) + suffix
    expect(new TextEncoder().encode(exact).byteLength).toBe(MAX_INQUIRY_BODY_BYTES)
    let upstream = fakeFetch(() => jsonResponse('{"code":200,"data":{"sent":true}}'))
    let response = await handleInquiry({ request: inquiryRequest(exact), env: env() }, { fetch: upstream.fetch })
    expect(response.status).toBe(200)
    expect(upstream.calls).toHaveLength(1)

    const tooLarge = prefix + 'x'.repeat(MAX_INQUIRY_BODY_BYTES - prefix.length - suffix.length + 1) + suffix
    expect(new TextEncoder().encode(tooLarge).byteLength).toBe(MAX_INQUIRY_BODY_BYTES + 1)
    upstream = fakeFetch(() => jsonResponse('{}'))
    response = await handleInquiry({ request: inquiryRequest(tooLarge), env: env() }, { fetch: upstream.fetch })
    expect(response.status).toBe(413)
    expect(response.headers.get('cache-control')).toBe('no-store')
    expect(upstream.calls).toHaveLength(0)
  })

  it('rejects an oversized Content-Length header before reading the body', async () => {
    const upstream = fakeFetch(() => jsonResponse('{}'))
    const request = new Request(INQUIRY_URL, {
      method: 'POST',
      headers: { Origin: ORIGIN, 'Content-Type': 'application/json', 'Content-Length': String(MAX_INQUIRY_BODY_BYTES + 1) },
      body: VALID_BODY
    })
    const response = await handleInquiry({ request, env: env() }, { fetch: upstream.fetch })
    expect(response.status).toBe(413)
    expect(upstream.calls).toHaveLength(0)
  })

  it('reads the body through the Web body mixin when the request stream is unavailable', async () => {
    const real = inquiryRequest(VALID_BODY)
    const streamless = {
      url: real.url,
      method: real.method,
      headers: real.headers,
      get body() { throw new Error('stream unavailable') },
      arrayBuffer: () => real.arrayBuffer()
    } as unknown as Request
    const upstream = fakeFetch(() => jsonResponse('{"code":200,"data":{"sent":true}}'))
    const response = await handleInquiry({ request: streamless, env: env() }, { fetch: upstream.fetch })
    expect(response.status).toBe(200)
    expect(upstream.calls).toHaveLength(1)
    expect(upstream.calls[0]!.bodyText).toBe(VALID_BODY)
  })

  it('fails safely with 503 when backend base or origin token is missing or invalid', async () => {
    const badEnvs: Array<Record<string, string | undefined>> = [
      {},
      { PORTAL_API_BASE: BASE },
      { PORTAL_API_ORIGIN_TOKEN: TOKEN },
      { PORTAL_API_BASE: 'not-a-url', PORTAL_API_ORIGIN_TOKEN: TOKEN },
      { PORTAL_API_BASE: 'ftp://api.example.test', PORTAL_API_ORIGIN_TOKEN: TOKEN },
      { PORTAL_API_BASE: BASE, PORTAL_API_ORIGIN_TOKEN: '   ' },
      { PORTAL_API_BASE: BASE, PORTAL_API_ORIGIN_TOKEN: 'token\r\nInjected: yes' },
      { PORTAL_API_BASE: BASE, PORTAL_API_ORIGIN_TOKEN: 'has space' }
    ]
    for (const badEnv of badEnvs) {
      const upstream = fakeFetch(() => jsonResponse('{}'))
      const response = await handleInquiry({ request: inquiryRequest(VALID_BODY), env: badEnv }, { fetch: upstream.fetch })
      expect(response.status).toBe(503)
      expect(response.headers.get('cache-control')).toBe('no-store')
      const text = await response.text()
      expect(text).not.toContain(TOKEN)
      expect(text).not.toContain(BASE)
      expect(text).not.toContain('api.example.test')
      expect(upstream.calls).toHaveLength(0)
    }
  })

  it('returns a sanitized 502 on network failure without leaking the cause, URL or token', async () => {
    const upstream = fakeFetch(() => { throw new TypeError('connect ECONNREFUSED ' + BASE + ' token=' + TOKEN) })
    const response = await handleInquiry({ request: inquiryRequest(VALID_BODY), env: env() }, { fetch: upstream.fetch })
    expect(response.status).toBe(502)
    expect(response.headers.get('cache-control')).toBe('no-store')
    const text = await response.text()
    expect(text).not.toContain('ECONNREFUSED')
    expect(text).not.toContain(BASE)
    expect(text).not.toContain(TOKEN)
    expect(() => JSON.parse(text)).not.toThrow()
  })

  it('returns a sanitized 504 when the upstream fetch times out', async () => {
    let aborted = false
    const upstream = fakeFetch((_url, init) => new Promise<Response>(() => {
      init.signal?.addEventListener('abort', () => { aborted = true })
    }))
    const started = Date.now()
    const response = await handleInquiry({ request: inquiryRequest(VALID_BODY), env: env() }, { fetch: upstream.fetch, timeoutMs: 15 })
    expect(Date.now() - started).toBeLessThan(1000)
    expect(response.status).toBe(504)
    expect(response.headers.get('cache-control')).toBe('no-store')
    expect(aborted).toBe(true)
    const text = await response.text()
    expect(text).not.toContain(TOKEN)
    expect(text).not.toContain(BASE)
    expect(() => JSON.parse(text)).not.toThrow()
    expect(DEFAULT_UPSTREAM_TIMEOUT_MS).toBeGreaterThanOrEqual(5000)
  })

  it('does not log inquiry personal data', async () => {
    const spies = [vi.spyOn(console, 'log'), vi.spyOn(console, 'info'), vi.spyOn(console, 'warn'), vi.spyOn(console, 'error')]
    const upstream = fakeFetch(() => jsonResponse('{"code":200,"data":{"sent":true}}'))
    const secretBody = JSON.stringify({ name: 'Private Person', contact: 'private@example.com', message: 'confidential requirement' })
    try {
      const response = await handleInquiry({ request: inquiryRequest(secretBody), env: env() }, { fetch: upstream.fetch })
      expect(response.status).toBe(200)
      for (const spy of spies) expect(spy).not.toHaveBeenCalled()
    } finally {
      for (const spy of spies) spy.mockRestore()
    }
  })
})
function viewRequest(segment: string, options: { method?: string; headers?: Record<string, string> } = {}) {
  return new Request(ORIGIN + '/api/featured-content/' + segment + '/view', {
    method: options.method ?? 'POST',
    ...(options.headers ? { headers: options.headers } : {})
  })
}

describe('POST /api/featured-content/:id/view edge handler', () => {
  it('forwards a positive integer id to the backend count endpoint and preserves the JSON response', async () => {
    const upstreamBody = JSON.stringify({ code: 200, message: '', data: { content_id: 123, view_count: 8 } })
    const upstream = fakeFetch(() => jsonResponse(upstreamBody, 200, { 'Cache-Control': 'public, max-age=300' }))
    const request = new Request(ORIGIN + '/api/featured-content/123/view', {
      method: 'POST',
      headers: { 'X-Origin-Token': 'forged', Cookie: 'session=secret', Authorization: 'Bearer browser', 'X-Custom': 'drop-me' }
    })
    const response = await handleViewCount({ request, env: env() }, { fetch: upstream.fetch })
    expect(response.status).toBe(200)
    expect(await response.text()).toBe(upstreamBody)
    expect(response.headers.get('cache-control')).toBe('no-store')
    expect(response.headers.get('content-type')).toContain('application/json')
    expect(upstream.calls).toHaveLength(1)
    const call = upstream.calls[0]!
    expect(call.url).toBe(BASE + '/api/featured-content/123/view')
    expect(call.init.method).toBe('POST')
    expect(call.headers['x-origin-token']).toBe(TOKEN)
    expect(JSON.stringify(call.headers)).not.toContain('forged')
    expect(call.headers.cookie).toBeUndefined()
    expect(call.headers.authorization).toBeUndefined()
    expect(call.headers['x-custom']).toBeUndefined()
    expect(call.bodyText).toBeUndefined()
    expect(call.init.redirect).toBe('manual')
  })

  it('rejects anything that is not a canonical positive integer id without calling upstream', async () => {
    const invalid = ['0', '-1', 'abc', '1.5', '001', '1e3', '+1', '12abc', '99999999999999999999', '0x10', '%31%32%33', ' 1', '1 ']
    for (const segment of invalid) {
      const upstream = fakeFetch(() => jsonResponse('{}'))
      const response = await handleViewCount({ request: viewRequest(segment), env: env() }, { fetch: upstream.fetch })
      expect(response.status, segment).toBe(400)
      expect(response.headers.get('cache-control')).toBe('no-store')
      expect(upstream.calls).toHaveLength(0)
    }
    for (const segment of ['1', '123', '2147483647', '9007199254740991']) {
      const upstream = fakeFetch(() => jsonResponse('{"code":200,"data":{"content_id":1,"view_count":1}}'))
      const response = await handleViewCount({ request: viewRequest(segment), env: env() }, { fetch: upstream.fetch })
      expect(response.status, segment).toBe(200)
      expect(upstream.calls).toHaveLength(1)
      expect(upstream.calls[0]!.url).toBe(BASE + '/api/featured-content/' + segment + '/view')
    }
  })

  it('rejects non-POST methods with 405 and Allow: POST', async () => {
    for (const method of ['GET', 'PUT', 'PATCH', 'DELETE', 'OPTIONS', 'HEAD']) {
      const upstream = fakeFetch(() => jsonResponse('{}'))
      const response = await handleViewCount({ request: viewRequest('123', { method }), env: env() }, { fetch: upstream.fetch })
      expect(response.status).toBe(405)
      expect(response.headers.get('allow')).toBe('POST')
      expect(response.headers.get('cache-control')).toBe('no-store')
      expect(upstream.calls).toHaveLength(0)
    }
  })

  it('only matches the exact /api/featured-content/:id/view path', async () => {
    const paths = [
      '/api/featured-content/123/view/',
      '/api/featured-content/123',
      '/api/featured-content/123/views',
      '/api/featured-content/123/other',
      '/api/featured-content/1/2/view',
      '/api/featured-content//view',
      '/api/featured-content/123/view/extra',
      '/api/other/123/view',
      '/api/portal/inquiries'
    ]
    for (const path of paths) {
      const upstream = fakeFetch(() => jsonResponse('{}'))
      const request = new Request(ORIGIN + path, { method: 'POST' })
      const response = await handleViewCount({ request, env: env() }, { fetch: upstream.fetch })
      expect(response.status, path).toBe(404)
      expect(response.headers.get('cache-control')).toBe('no-store')
      expect(upstream.calls).toHaveLength(0)
    }
  })

  it('preserves upstream failure statuses and bodies (404/429/500) and forces no-store', async () => {
    for (const [status, body] of [
      [404, '{"code":404,"message":"内容不存在"}'],
      [429, '{"code":429,"message":"too many"}'],
      [500, '{"code":500,"message":"internal"}']
    ] as const) {
      const upstream = fakeFetch(() => jsonResponse(body, status, { 'Cache-Control': 'public, max-age=60' }))
      const response = await handleViewCount({ request: viewRequest('123'), env: env() }, { fetch: upstream.fetch })
      expect(response.status).toBe(status)
      expect(await response.text()).toBe(body)
      expect(response.headers.get('cache-control')).toBe('no-store')
    }
  })

  it('fails safely with 503 when backend base or origin token is missing or invalid', async () => {
    for (const badEnv of [{}, { PORTAL_API_BASE: BASE }, { PORTAL_API_ORIGIN_TOKEN: TOKEN }, { PORTAL_API_BASE: 'not-a-url', PORTAL_API_ORIGIN_TOKEN: TOKEN }, { PORTAL_API_BASE: BASE, PORTAL_API_ORIGIN_TOKEN: '' }]) {
      const upstream = fakeFetch(() => jsonResponse('{}'))
      const response = await handleViewCount({ request: viewRequest('123'), env: badEnv }, { fetch: upstream.fetch })
      expect(response.status).toBe(503)
      expect(response.headers.get('cache-control')).toBe('no-store')
      const text = await response.text()
      expect(text).not.toContain(TOKEN)
      expect(text).not.toContain(BASE)
      expect(upstream.calls).toHaveLength(0)
    }
  })

  it('returns sanitized 502/504 errors when the upstream fails or times out', async () => {
    let upstream = fakeFetch(() => { throw new TypeError('connect ECONNREFUSED ' + BASE + ' token=' + TOKEN) })
    let response = await handleViewCount({ request: viewRequest('123'), env: env() }, { fetch: upstream.fetch })
    expect(response.status).toBe(502)
    expect(response.headers.get('cache-control')).toBe('no-store')
    let text = await response.text()
    expect(text).not.toContain('ECONNREFUSED')
    expect(text).not.toContain(TOKEN)
    expect(text).not.toContain(BASE)
    expect(() => JSON.parse(text)).not.toThrow()

    upstream = fakeFetch((_url, init) => new Promise<Response>(() => { init.signal?.addEventListener('abort', () => {}) }))
    response = await handleViewCount({ request: viewRequest('123'), env: env() }, { fetch: upstream.fetch, timeoutMs: 15 })
    expect(response.status).toBe(504)
    expect(response.headers.get('cache-control')).toBe('no-store')
    text = await response.text()
    expect(text).not.toContain(TOKEN)
    expect(text).not.toContain(BASE)
    expect(() => JSON.parse(text)).not.toThrow()
  })
})
