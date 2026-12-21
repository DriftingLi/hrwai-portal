import { getRequestURL, setResponseHeaders } from 'h3'
import { NO_STORE_CACHE_HEADERS } from '../../utils/cachePolicy'

// 先给每个 Worker 响应打上不缓存基线。页面成功渲染后由 cache-policy 插件覆盖为页面的公共边缘头；
// 代理由 onResponse 强制 no-store。sitemap 模块自己声明 Cache-Control，因此跳过。
export default defineEventHandler((event) => {
  if (getRequestURL(event).pathname.startsWith('/sitemap')) return
  setResponseHeaders(event, { ...NO_STORE_CACHE_HEADERS })
})
