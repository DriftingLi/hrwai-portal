// 后端 API 与静态资源代理。
// SSR 与浏览器 hydration 共用同源路径：/api/** 与 /static/** 转发到后端内部地址
// （runtimeConfig.apiInternalBase，部署时经 NUXT_API_INTERNAL_BASE 覆盖）。
//
// 回源鉴权（票 FL#1746）：源站 nginx 只有在 X-Origin-Token 命中时才采信 EdgeOne 传来的
// EO-Connecting-IP（真实客户端 IP）；否则退回「按边缘节点取 IP」。token 走部署环境变量
// （NUXT_API_ORIGIN_TOKEN），**不入仓**（本仓库是公开仓）。
import { createError, proxyRequest, setResponseHeaders, sendWebResponse } from 'h3'
import { buildProxyHeaders } from '../utils/originToken'
import { enforceProxyNoStore } from '../utils/proxyCache'

export default defineEventHandler(async (event) => {
  const path = event.path
  if (!path.startsWith('/api/') && !path.startsWith('/static/')) {
    return
  }

  const config = useRuntimeConfig(event)
  const base = (config.apiInternalBase as string).replace(/\/$/, '')

  // 回源 token 只能来自部署环境变量：抹掉浏览器自带的同名头，再注入配置值。
  delete event.node.req.headers['x-origin-token']
  const headers = buildProxyHeaders(config.apiOriginToken as string)

  // 公开图片只按 UUID 回源，不转发浏览器 Cookie、认证头或查询参数。
  if (event.method === 'GET' && /^\/api\/portal\/product-images\/[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(path)) {
    let image = await fetch(base + path, { headers, redirect: 'manual' })
    // 后端返回短期签名地址。只跟随已知图片 CDN，绝不转发回源凭据。
    const location = image.headers.get('location')
    if (image.status === 302 && location) {
      const target = new URL(location, base)
      if (target.origin === 'https://cdn.gdyidao.cn') {
        await image.body?.cancel()
        image = await fetch(target, { redirect: 'manual' })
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

  try {
    return await proxyRequest(event, base + path, {
      headers: Object.keys(headers ?? {}).length ? headers : undefined,
      // h3 在发送前回调：覆盖上游缓存头，避免 Workers Cache 按上游或启发式策略缓存代理响应。
      onResponse(event) {
        enforceProxyNoStore(event.node.res)
      }
    })
  } catch {
    // 后端不可达时返回 502，避免预渲染/页面因上游异常整体 500
    throw createError({
      statusCode: 502,
      statusMessage: '上游服务暂不可用',
      message: 'upstream unavailable'
    })
  }
})
