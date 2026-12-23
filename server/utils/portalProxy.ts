import { createError, proxyRequest, sendWebResponse, setResponseHeaders, type H3Event } from 'h3'
import { buildProxyHeaders } from './originToken'
import { enforceProxyNoStore } from './proxyCache'
import { isPortalProxyRequest, matchPortalProxyRoute } from './proxyPolicy'
import { startProxyDeadline } from './proxyTimeout'

export interface PortalProxyConfig {
  apiInternalBase: string
  apiOriginToken?: string
  apiProxyTimeoutMs?: unknown
}

function clearResponseHeaders(res: H3Event['node']['res']): void {
  for (const name of res.getHeaderNames()) res.removeHeader(name)
}

// 上游 26ad9b1 的公开产品图片缓存：只跟随已知图片 CDN 的短期签名跳转，
// 不向 CDN 转发回源凭据；任何非公开/非图片/带查询参数的响应仍走 no-store。
export function isCacheableProductImagePath(requestUrl: string): boolean {
  return /^\/api\/portal\/product-images\/[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(requestUrl)
}

async function proxyProductImage(
  event: H3Event, base: string, rawUrl: string, headers: Record<string, string> | undefined,
  deadline: ReturnType<typeof startProxyDeadline>
) {
  // path 含查询串，不能命中缓存；查询参数会改变上游图片返回，不把这种响应当公开图缓存。
  if (new URL(rawUrl, 'http://portal.local').search || !isCacheableProductImagePath(rawUrl)) {
    return null
  }
  let image = await fetch(base + rawUrl, { headers, redirect: 'manual', signal: deadline.signal })
  // 后端返回短期签名地址。只跟随已知图片 CDN，绝不转发回源凭据。
  const location = image.headers.get('location')
  if (image.status === 302 && location) {
    const target = new URL(location, base)
    if (target.origin === 'https://cdn.gdyidao.cn') {
      await image.body?.cancel()
      image = await fetch(target, { redirect: 'manual', signal: deadline.signal })
    }
  }
  const type = image.headers.get('content-type') || ''
  if (image.status === 200 && /^image\/(webp|avif|jpeg|png|gif)(;|$)/i.test(type) &&
      !image.headers.has('set-cookie') && !/private|no-store/i.test(image.headers.get('cache-control') || '')) {
    setResponseHeaders(event, {
      'Content-Type': type,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'public, max-age=3600',
      'Cloudflare-CDN-Cache-Control': 'public, max-age=86400, stale-while-revalidate=3600'
    })
    return image.body
  }
  const safe = new Headers(image.headers)
  safe.delete('cdn-cache-control')
  safe.set('cache-control', 'no-store')
  safe.set('cloudflare-cdn-cache-control', 'no-store')
  return sendWebResponse(event, new Response(image.body, { status: image.status, headers: safe }))
}

/** 经 runtimeConfig 驱动的门户同源代理；可脱离 Nuxt 自动导入在 h3 应用中集成测试。 */
export async function proxyPortalRequest(event: H3Event, config: PortalProxyConfig) {
  const rawUrl = event.node.req.url ?? ''
  if (!isPortalProxyRequest(rawUrl)) return

  const match = matchPortalProxyRoute(event.node.req.method ?? '', rawUrl)
  if (!match) {
    // 未列出的路径/方法不触碰上游；错误响应也不允许被任何 CDN 缓存。
    enforceProxyNoStore(event.node.res)
    throw createError({ statusCode: 404, statusMessage: 'Not Found', message: 'not found' })
  }

  const base = String(config.apiInternalBase).replace(/\/+$/, '')
  // 回源 token 只能来自部署环境变量：抹掉浏览器自带的同名头，再注入配置值。
  delete event.node.req.headers['x-origin-token']
  const headers = buildProxyHeaders(String(config.apiOriginToken ?? ''))
  const deadline = startProxyDeadline(config.apiProxyTimeoutMs)

  try {
    if (event.method === 'GET' && match.route === 'portal-product-image') {
      const image = await proxyProductImage(event, base, rawUrl, headers, deadline)
      if (image !== null) return image
    }
    return await proxyRequest(event, base + rawUrl, {
      headers: headers && Object.keys(headers).length ? headers : undefined,
      fetchOptions: { signal: deadline.signal },
      // JSON 小响应等完整正文再发送，慢正文也能转成结构化 504；媒体/静态保持流式，
      // 响应头到达后即清计时器，不让长视频或大文件读取受首包期限影响。
      ...(match.buffered ? { sendStream: false } : {}),
      onResponse(event) {
        enforceProxyNoStore(event.node.res)
        if (!match.buffered) deadline.clear()
      }
    })
  } catch {
    const timedOut = deadline.didTimeout()
    deadline.clear()
    // 流式响应已开始后无法改状态码，只能断掉而不把部分上游错误当正文。
    if (event.node.res.headersSent) {
      event.node.res.destroy()
      return
    }
    // 缓冲响应可能已收到上游头（含 set-cookie 等），失败时必须全部丢掉。
    clearResponseHeaders(event.node.res)
    enforceProxyNoStore(event.node.res)
    if (timedOut) {
      throw createError({ statusCode: 504, statusMessage: '上游响应超时', message: 'upstream timeout' })
    }
    // 其他上游失败保持 502，不把底层异常/地址/token 带给调用方。
    throw createError({ statusCode: 502, statusMessage: '上游服务暂不可用', message: 'upstream unavailable' })
  } finally {
    deadline.clear()
  }
}
