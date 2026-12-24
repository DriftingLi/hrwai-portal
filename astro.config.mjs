import { defineConfig } from 'astro/config'
import vue from '@astrojs/vue'

// EdgeOne Makers 静态交付：不配置适配器 / SSR 入口，构建产物仅为静态文件。
// 站点地址由构建环境 PORTAL_SITE_URL 提供；页面层会在加载快照时再次校验必填环境变量。
function normalizedSite(raw) {
  const value = (raw || '').trim()
  if (!value) return undefined
  try {
    const url = new URL(value)
    url.pathname = url.pathname.replace(/\/+$/, '')
    const host = url.hostname
    if (!host.startsWith('www.') && host.includes('.') && !/^\d+\.\d+\.\d+\.\d+$/.test(host)) {
      url.hostname = 'www.' + host
    }
    return (url.origin + url.pathname).replace(/\/+$/, '')
  } catch {
    return undefined
  }
}

export default defineConfig({
  output: 'static',
  ...(normalizedSite(process.env.PORTAL_SITE_URL) ? { site: normalizedSite(process.env.PORTAL_SITE_URL) } : {}),
  integrations: [vue()],
  build: {
    format: 'directory'
  },
  vite: {
    build: {
      // 旧 WebView 不支持 lightningcss 输出的 range 媒体查询语法；关闭 CSS 压缩保留 max-width。
      cssMinify: false
    }
  }
})
