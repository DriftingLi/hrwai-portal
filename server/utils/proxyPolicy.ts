// 门户代理的唯一放行清单。这里只列门户实际公开调用（或公开响应重定向到的静态文件），
// 不按后端公开路由全集或通配符转发：内部、管理端、兄弟业务接口一律在本地 404。
// 每项都同时约束方法；入参按后端生成/校验的规范形式匹配，不接受任意的 URL 编码变体。

export interface PortalProxyRoute {
  /** 稳定名称，供测试、日志与排查对照调用面。 */
  route: string
  /** true 会等待完整响应体（JSON 小响应）；false 先清计时器再流式发送媒体。 */
  buffered: boolean
}

type Rule = PortalProxyRoute & { methods: readonly string[], pattern: RegExp }

const PRODUCT_CODE = '[a-z0-9][a-z0-9_-]{0,63}'
const CASE_SLUG = '(?=.{1,120}$)[a-z0-9]+(?:-[a-z0-9]+)*'
const POSITIVE_ID = '[1-9][0-9]{0,18}'
const UUID = '[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}'
const MEDIA_ID = '[0-9a-f]{64}'
// portalshowcase/variant.go 的公开变体；原图 original 不属于公开列表。
const PUBLIC_MEDIA_FILE = '(?:thumb\.jpg|detail\.jpg|hd\.jpg|play\.mp4)'

// 顺序即阅读顺序：每条对应 api/featured.ts、api/portalProducts.ts、组件里的公开调用。
const API_RULES: readonly Rule[] = [
  { route: 'featured-list', methods: ['GET'], pattern: /^\/api\/featured-contents$/, buffered: true },
  { route: 'featured-detail', methods: ['GET'], pattern: new RegExp('^/api/featured-content/' + POSITIVE_ID + '$'), buffered: true },
  { route: 'featured-view', methods: ['POST'], pattern: new RegExp('^/api/featured-content/' + POSITIVE_ID + '/view$'), buffered: true },
  { route: 'portal-product-list', methods: ['GET'], pattern: /^\/api\/portal\/products$/, buffered: true },
  { route: 'portal-product-counts', methods: ['GET'], pattern: /^\/api\/portal\/product-counts$/, buffered: true },
  { route: 'portal-product-detail', methods: ['GET'], pattern: new RegExp('^/api/portal/products/' + PRODUCT_CODE + '$'), buffered: true },
  { route: 'portal-product-related', methods: ['GET'], pattern: new RegExp('^/api/portal/products/' + PRODUCT_CODE + '/related$'), buffered: true },
  { route: 'portal-product-image', methods: ['GET'], pattern: new RegExp('^/api/portal/product-images/' + UUID + '$'), buffered: true },
  { route: 'portal-case-filters', methods: ['GET'], pattern: /^\/api\/portal\/case-filters$/, buffered: true },
  { route: 'portal-case-list', methods: ['GET'], pattern: /^\/api\/portal\/cases$/, buffered: true },
  { route: 'portal-case-detail', methods: ['GET'], pattern: new RegExp('^/api/portal/cases/' + CASE_SLUG + '$'), buffered: true },
  { route: 'portal-showcase-featured', methods: ['GET'], pattern: /^\/api\/portal\/showcase-featured$/, buffered: true },
  { route: 'portal-media', methods: ['GET'], pattern: new RegExp('^/api/portal/media/' + MEDIA_ID + '/' + PUBLIC_MEDIA_FILE + '$'), buffered: false },
  { route: 'portal-inquiry-submit', methods: ['POST'], pattern: /^\/api\/portal\/inquiries$/, buffered: true }
]

// LocalStorage 把附件公开 URL 写成 /static/uploads/<目录>/<文件名>。只放行门户实际展示的四个目录；
// 目录由 FL filestore/attachment.go 定义。公共文件名保留用户上传名（可含 Unicode、空格与常见标点，客户端通常百分号编码）。
const STATIC_RULES: readonly { prefix: string, route: string }[] = [
  { prefix: '/static/uploads/featured/docx/', route: 'static-featured-docx' },
  { prefix: '/static/uploads/featured/docx-media/', route: 'static-featured-docx-media' },
  { prefix: '/static/uploads/featured/', route: 'static-featured-image' },
  { prefix: '/static/uploads/images/portal-products/', route: 'static-portal-product-image' }
]
// 解码一次后必须是单个普通文件名：不以点/空白开头，不含控制/格式字符、空白开头、/、\\ 或残留的 %。
const SAFE_STATIC_FILENAME = /^[^\p{C}\s./\\%][^\p{C}/\\%]*$/u

function rawPath(requestUrl: string): string {
  const query = requestUrl.indexOf('?')
  return query === -1 ? requestUrl : requestUrl.slice(0, query)
}

/** 是否属于需要门户代理裁决的命名空间（未命中清单也要本地 404，不能落到 Nuxt 页面）。 */
export function isPortalProxyRequest(requestUrl: string): boolean {
  const path = rawPath(requestUrl)
  return path === '/api' || path.startsWith('/api/') || path === '/static' || path.startsWith('/static/')
}

function matchStatic(method: string, path: string): PortalProxyRoute | undefined {
  if (method !== 'GET' && method !== 'HEAD') return
  for (const rule of STATIC_RULES) {
    if (!path.startsWith(rule.prefix)) continue
    const rawName = path.slice(rule.prefix.length)
    if (!rawName || rawName.includes('/')) return
    let name: string
    try { name = decodeURIComponent(rawName) } catch { return }
    // 只解码一次：二次编码的 % 仍会命中 \\ 校验前的 % 拒绝规则；/ 与 \\ 同样在这里拒绝。
    return SAFE_STATIC_FILENAME.test(name) ? { route: rule.route, buffered: false } : undefined
  }
}

/** 仅对匹配的 (method, raw request URL) 返回放行项；未命中或方法不符返回 undefined。 */
export function matchPortalProxyRoute(method: string, requestUrl: string): PortalProxyRoute | undefined {
  const path = rawPath(requestUrl)
  if (path.startsWith('/static/')) return matchStatic(method, path)
  for (const rule of API_RULES) {
    if (rule.methods.includes(method) && rule.pattern.test(path)) {
      return { route: rule.route, buffered: rule.buffered }
    }
  }
}
