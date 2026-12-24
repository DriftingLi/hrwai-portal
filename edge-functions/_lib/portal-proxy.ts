// EdgeOne Makers Edge Functions shared proxy logic (V8 runtime, no Node.js built-ins or npm packages).
// Pure Web APIs only: Request / Response / URL / AbortController / crypto-free. Environment variables
// must be read from `context.env` (configured in the Makers console), never from a Node-style environment.
// Client headers are never forwarded: the upstream request is rebuilt from a small allowlist and the
// origin token comes only from the deployment environment. Responses are always forced to no-store.

export interface EdgeEnv {
  [name: string]: string | undefined
  PORTAL_API_BASE?: string
  PORTAL_API_ORIGIN_TOKEN?: string
}

export interface EdgeContext {
  request: Request
  env?: EdgeEnv
  params?: Record<string, string | undefined>
}

export type EdgeFetch = (input: string | URL | Request, init?: RequestInit) => Promise<Response>

export interface EdgeDeps {
  fetch?: EdgeFetch
  timeoutMs?: number
}

/** Upstream request timeout; keeps failures bounded without touching the platform CPU budget. */
export const DEFAULT_UPSTREAM_TIMEOUT_MS = 8000

/** Matches the portal-backstage inquiry endpoint limit (16 KiB) and stays far below the 1 MiB platform cap. */
export const MAX_INQUIRY_BODY_BYTES = 16 * 1024

const INQUIRY_PATH = '/api/portal/inquiries'
const VIEW_PATH_PREFIX = '/api/featured-content/'
const VIEW_PATH_SUFFIX = '/view'
const VIEW_PATH_PATTERN = /^\/api\/featured-content\/([^/]+)\/view$/

interface UpstreamConfig {
  base: string
  token: string
}

const JSON_HEADERS: Record<string, string> = {
  'content-type': 'application/json; charset=utf-8',
  'cache-control': 'no-store',
  'x-content-type-options': 'nosniff'
}

function jsonError(status: number, message: string, extra: Record<string, string> = {}): Response {
  return new Response(JSON.stringify({ code: status, message }), {
    status,
    headers: { ...JSON_HEADERS, ...extra }
  })
}

function readUpstreamConfig(env: EdgeEnv | undefined): UpstreamConfig | undefined {
  if (!env) return undefined
  const rawBase = (env.PORTAL_API_BASE ?? '').trim()
  const token = (env.PORTAL_API_ORIGIN_TOKEN ?? '').trim()
  if (!rawBase || !token) return undefined
  // Header values must be visible ASCII; reject whitespace/control characters before calling fetch.
  if (!/^[\x21-\x7e]+$/.test(token)) return undefined
  let parsed: URL
  try {
    parsed = new URL(rawBase)
  } catch {
    return undefined
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return undefined
  if (parsed.username || parsed.password || parsed.search || parsed.hash) return undefined
  return { base: rawBase.replace(/\/+$/, ''), token }
}

function resolveTimeout(timeoutMs: number | undefined): number {
  return typeof timeoutMs === 'number' && Number.isFinite(timeoutMs) && timeoutMs > 0
    ? timeoutMs
    : DEFAULT_UPSTREAM_TIMEOUT_MS
}

function parseMediaType(value: string | null): string {
  const [mediaType] = (value ?? '').split(';', 1)
  return (mediaType ?? '').trim().toLowerCase()
}

function isSameOriginRequest(request: Request): boolean {
  const origin = request.headers.get('origin')
  if (origin !== null) {
    let requestOrigin: string
    try {
      requestOrigin = new URL(request.url).origin
    } catch {
      return false
    }
    if (origin !== requestOrigin) return false
  }
  const fetchSite = request.headers.get('sec-fetch-site')
  if (fetchSite !== null && fetchSite.trim().toLowerCase() !== 'same-origin') return false
  return true
}

type BodyReadResult =
  | { ok: true; bytes: Uint8Array }
  | { ok: false; tooLarge: boolean }

async function readBodyWithLimit(request: Request, maxBytes: number): Promise<BodyReadResult> {
  const declared = request.headers.get('content-length')
  if (declared !== null) {
    const trimmed = declared.trim()
    if (/^\d+$/.test(trimmed) && Number(trimmed) > maxBytes) return { ok: false, tooLarge: true }
  }
  if (!request.body) return { ok: true, bytes: new Uint8Array(0) }
  const reader = request.body.getReader()
  const chunks: Uint8Array[] = []
  let total = 0
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      if (!value || value.byteLength === 0) continue
      total += value.byteLength
      if (total > maxBytes) {
        try {
          await reader.cancel()
        } catch {
          // The request is being rejected anyway; a failed cancel must not turn into a 500.
        }
        return { ok: false, tooLarge: true }
      }
      chunks.push(value)
    }
  } catch {
    return { ok: false, tooLarge: false }
  }
  const bytes = new Uint8Array(total)
  let offset = 0
  for (const chunk of chunks) {
    bytes.set(chunk, offset)
    offset += chunk.byteLength
  }
  return { ok: true, bytes }
}

function parseJsonObject(bytes: Uint8Array): Record<string, unknown> | undefined {
  let text: string
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    return undefined
  }
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    return undefined
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return undefined
  return parsed as Record<string, unknown>
}

type ForwardResult =
  | { kind: 'response'; response: Response }
  | { kind: 'timeout' }
  | { kind: 'network' }

async function forwardToUpstream(
  fetchImpl: EdgeFetch | undefined,
  url: string,
  init: RequestInit,
  timeoutMs: number
): Promise<ForwardResult> {
  if (!fetchImpl) return { kind: 'network' }
  const controller = new AbortController()
  let timer: ReturnType<typeof setTimeout> | undefined
  let timedOut = false
  const timeout = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => {
      timedOut = true
      controller.abort()
      reject(new Error('upstream timeout'))
    }, timeoutMs)
  })
  try {
    const response = await Promise.race([fetchImpl(url, { ...init, signal: controller.signal }), timeout])
    return { kind: 'response', response }
  } catch {
    return timedOut ? { kind: 'timeout' } : { kind: 'network' }
  } finally {
    if (timer !== undefined) clearTimeout(timer)
  }
}

function passthroughResponse(upstream: Response): Response {
  const headers: Record<string, string> = {
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff'
  }
  const contentType = upstream.headers.get('content-type')
  if (contentType) headers['content-type'] = contentType
  const retryAfter = upstream.headers.get('retry-after')
  if (retryAfter) headers['retry-after'] = retryAfter
  return new Response(upstream.body, { status: upstream.status, headers })
}

function defaultFetch(): EdgeFetch | undefined {
  return typeof fetch === 'function' ? fetch : undefined
}

/** POST /api/portal/inquiries — same-origin JSON only, 16 KiB cap, token injected server-side. */
export async function handleInquiry(context: EdgeContext, deps: EdgeDeps = {}): Promise<Response> {
  const { request } = context
  let url: URL
  try {
    url = new URL(request.url)
  } catch {
    return jsonError(400, 'invalid request')
  }
  if (url.pathname !== INQUIRY_PATH) return jsonError(404, 'not found')
  if (request.method !== 'POST') return jsonError(405, 'method not allowed', { allow: 'POST' })
  if (!isSameOriginRequest(request)) return jsonError(403, 'forbidden')
  if (parseMediaType(request.headers.get('content-type')) !== 'application/json') {
    return jsonError(415, 'unsupported media type')
  }
  const body = await readBodyWithLimit(request, MAX_INQUIRY_BODY_BYTES)
  if (!body.ok) return body.tooLarge ? jsonError(413, 'payload too large') : jsonError(400, 'invalid request')
  if (!parseJsonObject(body.bytes)) return jsonError(400, 'invalid json')

  const config = readUpstreamConfig(context.env)
  if (!config) return jsonError(503, 'service unavailable')

  const init: RequestInit = {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      accept: 'application/json',
      'x-origin-token': config.token
    },
    body: body.bytes as unknown as BodyInit,
    redirect: 'manual'
  }
  const result = await forwardToUpstream(deps.fetch ?? defaultFetch(), config.base + INQUIRY_PATH, init, resolveTimeout(deps.timeoutMs))
  if (result.kind === 'timeout') return jsonError(504, 'upstream timeout')
  if (result.kind === 'network') return jsonError(502, 'upstream unavailable')
  return passthroughResponse(result.response)
}
function parsePositiveIntId(raw: string): number | undefined {
  if (!/^[1-9][0-9]*$/.test(raw)) return undefined
  const value = Number(raw)
  if (!Number.isSafeInteger(value) || value <= 0) return undefined
  return value
}

/** POST /api/featured-content/:id/view — positive integer id only; forwards to the backend view counter. */
export async function handleViewCount(context: EdgeContext, deps: EdgeDeps = {}): Promise<Response> {
  const { request } = context
  let url: URL
  try {
    url = new URL(request.url)
  } catch {
    return jsonError(400, 'invalid request')
  }
  const match = VIEW_PATH_PATTERN.exec(url.pathname)
  if (!match) return jsonError(404, 'not found')
  if (request.method !== 'POST') return jsonError(405, 'method not allowed', { allow: 'POST' })
  const id = parsePositiveIntId(match[1] ?? '')
  if (id === undefined) return jsonError(400, 'invalid id')

  const config = readUpstreamConfig(context.env)
  if (!config) return jsonError(503, 'service unavailable')

  const init: RequestInit = {
    method: 'POST',
    headers: {
      accept: 'application/json',
      'x-origin-token': config.token
    },
    redirect: 'manual'
  }
  const upstreamUrl = config.base + VIEW_PATH_PREFIX + String(id) + VIEW_PATH_SUFFIX
  const result = await forwardToUpstream(deps.fetch ?? defaultFetch(), upstreamUrl, init, resolveTimeout(deps.timeoutMs))
  if (result.kind === 'timeout') return jsonError(504, 'upstream timeout')
  if (result.kind === 'network') return jsonError(502, 'upstream unavailable')
  return passthroughResponse(result.response)
}
