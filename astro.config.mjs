import { defineConfig } from 'astro/config'
import vue from '@astrojs/vue'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'

// Astro/Vite 只把 .env 暴露给 import.meta.env，不会填充 process.env；而构建/开发页面层读取的是
// process.env 的 PORTAL_* 契约。这里在配置加载时把项目根 .env 载入 process.env（已存在的
// 环境变量优先，因此 CI / EdgeOne 控制台 / shell export 始终覆盖 .env）。
const rootEnv = resolve(process.cwd(), '.env')
if (existsSync(rootEnv) && typeof process.loadEnvFile === 'function') {
  process.loadEnvFile(rootEnv)
}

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
    // Fixture development only. Production continues to use the existing Edge inquiry proxy.
    server: process.env.PORTAL_SNAPSHOT_MODE === 'fixture' ? {
      proxy: { '/api/portal/inquiries': 'http://127.0.0.1:8080' }
    } : undefined,
    build: {
      // 旧 WebView 不支持 lightningcss 输出的 range 媒体查询语法；关闭 CSS 压缩保留 max-width。
      cssMinify: false
    }
  }
})
