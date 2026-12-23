import { createServer, request, type IncomingMessage, type Server, type ServerResponse } from 'node:http'
import type { AddressInfo } from 'node:net'
import type { Socket } from 'node:net'
import { createApp, eventHandler, toNodeListener } from 'h3'
import { afterEach, describe, expect, it } from 'vitest'
import { proxyPortalRequest, type PortalProxyConfig } from '../portalProxy'

type Upstream = (req: IncomingMessage, res: ServerResponse, body: string) => void | Promise<void>
const closeServers: (() => Promise<void>)[] = []

async function listen(server: Server): Promise<{ port: number, base: string }> {
  const sockets = new Set<Socket>()
  server.on('connection', (socket) => {
    sockets.add(socket)
    socket.once('close', () => sockets.delete(socket))
  })
  await new Promise<void>((resolve, reject) => {
    server.once('error', reject)
    server.listen(0, '127.0.0.1', resolve)
  })
  closeServers.push(async () => {
    for (const socket of sockets) socket.destroy()
    await new Promise<void>(resolve => server.close(() => resolve()))
  })
  const port = (server.address() as AddressInfo).port
  return { port, base: 'http://127.0.0.1:' + port }
}

async function startUpstream(handler: Upstream) {
  const server = createServer((req, res) => {
    const chunks: Buffer[] = []
    req.on('data', chunk => chunks.push(Buffer.from(chunk)))
    req.on('end', () => {
      Promise.resolve(handler(req, res, Buffer.concat(chunks).toString('utf8'))).catch(() => {
        if (!res.headersSent) res.writeHead(500)
        res.end()
      })
    })
  })
  return listen(server)
}

async function startPortal(upstreamBase: string, timeoutMs?: unknown, token = 'server-secret') {
  const config: PortalProxyConfig = {
    apiInternalBase: upstreamBase,
    apiOriginToken: token,
    apiProxyTimeoutMs: timeoutMs
  }
  const app = createApp()
  app.use(eventHandler(event => proxyPortalRequest(event, config)))
  return listen(createServer(toNodeListener(app)))
}

function rawRequest(port: number, path: string, method = 'GET'): Promise<{ status: number, headers: IncomingMessage['headers'], body: string }> {
  return new Promise((resolve, reject) => {
    const req = request({ host: '127.0.0.1', port, path, method }, (res) => {
      const chunks: Buffer[] = []
      res.on('data', chunk => chunks.push(Buffer.from(chunk)))
      res.on('end', () => resolve({ status: res.statusCode ?? 0, headers: res.headers, body: Buffer.concat(chunks).toString('utf8') }))
    })
    req.once('error', reject)
    req.end()
  })
}

afterEach(async () => {
  while (closeServers.length) await closeServers.pop()!()
})

describe('portal proxy forwarding', () => {
  it('forwards an allowed GET with its raw query, replaces a forged token, and keeps no-store', async () => {
    let captured: { url?: string, method?: string, headers?: IncomingMessage['headers'] } = {}
    const upstream = await startUpstream((req, res) => {
      captured = { url: req.url, method: req.method, headers: req.headers }
      res.writeHead(200, {
        'content-type': 'application/json',
        'cache-control': 'public, max-age=600',
        'cloudflare-cdn-cache-control': 'public, max-age=600',
        'cdn-cache-control': 'public, max-age=600'
      })
      res.end(JSON.stringify({ data: [{ id: 'fl-v7' }] }))
    })
    const portal = await startPortal(upstream.base)
    const path = '/api/portal/products?category=large-forklifts&scope=subtree&next=%2Fadmin%2Fsecret'
    const response = await fetch(portal.base + path, { headers: { 'x-origin-token': 'forged-by-browser' } })
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ data: [{ id: 'fl-v7' }] })
    expect(captured.url).toBe(path)
    expect(captured.method).toBe('GET')
    expect(captured.headers?.['x-origin-token']).toBe('server-secret')
    expect(response.headers.get('cache-control')).toBe('no-store')
    expect(response.headers.get('cloudflare-cdn-cache-control')).toBe('no-store')
    expect(response.headers.get('cdn-cache-control')).toBeNull()
  })

  it('forwards a POST JSON body and continuation headers unchanged', async () => {
    let captured: { body?: string, method?: string, headers?: IncomingMessage['headers'] } = {}
    const upstream = await startUpstream((req, res, body) => {
      captured = { body, method: req.method, headers: req.headers }
      res.writeHead(201, { 'content-type': 'application/json' })
      res.end(JSON.stringify({ data: { sent: true } }))
    })
    const portal = await startPortal(upstream.base)
    const payload = JSON.stringify({ name: 'Ada', contact: 'ada@example.com', message: '询价', source: 'home' })
    const response = await fetch(portal.base + '/api/portal/inquiries', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'accept-language': 'en-US' },
      body: payload
    })
    expect(response.status).toBe(201)
    expect(await response.json()).toEqual({ data: { sent: true } })
    expect(captured.method).toBe('POST')
    expect(captured.body).toBe(payload)
    expect(captured.headers?.['content-type']).toContain('application/json')
    expect(captured.headers?.['accept-language']).toBe('en-US')
    expect(captured.headers?.['x-origin-token']).toBe('server-secret')
    expect(response.headers.get('cache-control')).toBe('no-store')
  })

  it('strips a forged token even when no origin token is configured', async () => {
    let seenToken: string | string[] | undefined = 'not-called'
    const upstream = await startUpstream((req, res) => {
      seenToken = req.headers['x-origin-token']
      res.writeHead(200, { 'content-type': 'application/json' })
      res.end('{"data":[]}')
    })
    const portal = await startPortal(upstream.base, 500, '')
    const response = await fetch(portal.base + '/api/portal/products', { headers: { 'X-Origin-Token': 'forged' } })
    expect(response.status).toBe(200)
    expect(seenToken).toBeUndefined()
  })
})

describe('portal proxy default deny', () => {
  it.each([
    ['POST', '/api/portal/products'],
    ['GET', '/api/admin/users?token=secret'],
    ['GET', '/api/portal/industries'],
    ['GET', '/api/portal/products/%2e%2e/%2e%2e/admin'],
    ['GET', '/api/portal/products/../admin'],
    ['POST', '/api/admin/featured-content/upload-image'],
    ['GET', '/static/uploads/featured/%2e%2e/avatars/me.png'],
    ['GET', '/static/uploads/featured/../avatars/me.png'],
    ['GET', '/static/uploads/avatars/me.png'],
    ['GET', '/static/uploads/images/portal-products/a%2fb.webp'],
    ['GET', '/api/portal/media/aaaa/original']
  ])('returns local 404 with no-store for %s %s without touching upstream', async (method, path) => {
    let upstreamCalls = 0
    const upstream = await startUpstream((req, res) => {
      upstreamCalls += 1
      res.writeHead(200)
      res.end('should not be reached')
    })
    const portal = await startPortal(upstream.base)
    const response = await rawRequest(portal.port, path, method)
    expect(response.status).toBe(404)
    expect(response.headers['cache-control']).toBe('no-store')
    expect(response.headers['cloudflare-cdn-cache-control']).toBe('no-store')
    expect(response.headers['cdn-cache-control']).toBeUndefined()
    expect(response.body).not.toContain('should not be reached')
    expect(response.body).not.toContain('server-secret')
    expect(response.body).not.toContain(upstream.base)
    expect(upstreamCalls).toBe(0)
  })
})

describe('portal proxy timeout and failures', () => {
  it('aborts a slow upstream, closes its connection, and returns structured 504 no-store', async () => {
    let upstreamClosed!: () => void
    const closed = new Promise<void>(resolve => { upstreamClosed = resolve })
    const upstream = await startUpstream((req) => { req.socket.once('close', upstreamClosed) })
    const portal = await startPortal(upstream.base, 80)
    const started = Date.now()
    const response = await fetch(portal.base + '/api/portal/products', { headers: { 'x-origin-token': 'forged' } })
    const elapsed = Date.now() - started
    const body = await response.json()
    expect(response.status).toBe(504)
    expect(body).toMatchObject({ statusCode: 504, statusMessage: '上游响应超时' })
    expect(response.headers.get('cache-control')).toBe('no-store')
    expect(response.headers.get('cloudflare-cdn-cache-control')).toBe('no-store')
    expect(JSON.stringify(body)).not.toContain('server-secret')
    expect(JSON.stringify(body)).not.toContain(upstream.base)
    expect(elapsed).toBeLessThan(1500)
    await Promise.race([closed, new Promise<void>((_, reject) => setTimeout(() => reject(new Error('upstream was not aborted')), 1500))])
  })

  it('also times out an upstream that sends headers but stalls the response body', async () => {
    let upstreamClosed!: () => void
    const closed = new Promise<void>(resolve => { upstreamClosed = resolve })
    const upstream = await startUpstream((req, res) => {
      req.socket.once('close', upstreamClosed)
      res.writeHead(200, { 'content-type': 'application/json' })
      res.write('{"data":')
    })
    const portal = await startPortal(upstream.base, 80)
    const response = await fetch(portal.base + '/api/portal/products')
    const body = await response.json()
    expect(response.status).toBe(504)
    expect(body).toMatchObject({ statusCode: 504 })
    expect(response.headers.get('cache-control')).toBe('no-store')
    expect(response.headers.get('cloudflare-cdn-cache-control')).toBe('no-store')
    await Promise.race([closed, new Promise<void>((_, reject) => setTimeout(() => reject(new Error('stalled upstream was not aborted')), 1500))])
  })

  it('keeps fast upstream failures as structured 502 no-store without leaking internals', async () => {
    let probe: { base: string } | undefined = await startUpstream((_req, res) => { res.end() })
    const base = probe.base
    await closeServers.pop()!()
    probe = undefined
    const portal = await startPortal(base, 8000)
    const response = await fetch(portal.base + '/api/portal/products')
    const body = await response.json()
    expect(response.status).toBe(502)
    expect(body).toMatchObject({ statusCode: 502, statusMessage: '上游服务暂不可用' })
    expect(response.headers.get('cache-control')).toBe('no-store')
    expect(response.headers.get('cloudflare-cdn-cache-control')).toBe('no-store')
    expect(JSON.stringify(body)).not.toContain('server-secret')
    expect(JSON.stringify(body)).not.toContain(base)
  })
})
