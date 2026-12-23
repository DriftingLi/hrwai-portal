// https://nuxt.com/docs/api/configuration/nuxt-config
import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { resolveProxyTimeoutMs } from './server/utils/proxyTimeout'
import { buildSiteUrl } from './utils/siteUrl'

// 站点地址统一由 PORTAL_SITE_URL 提供（刻意不用 NUXT_PUBLIC_SITE_URL：
// 后者会自动映射 runtimeConfig.public.siteUrl 并在运行时覆盖配置期归一化结果，
// 导致 canonical/sitemap 出现非 www 版本）。
// 此处归一化为 www 固定版（SEO 决策，见 utils/siteUrl.ts）。
const siteUrl = buildSiteUrl('/', process.env.PORTAL_SITE_URL || '').replace(/\/$/, '')

// 打包必须显式给站址：缺省不报错，只会静默产出相对 canonical 与 http://localhost 的
// sitemap/robots（票 #67）。generate 与 build 同属产物构建（产物里同样写死 site.url），一并拦；
// dev / typecheck / prepare 不拦，免得本地门禁被误伤。
if (!siteUrl && ['build', 'generate'].some(command => process.argv.includes(command))) {
  throw new Error('[portal] 构建缺少 PORTAL_SITE_URL：canonical / sitemap / robots 会退化成相对地址或 http://localhost。请设置（如 https://www.hrwai.cn）后重试。')
}

// 训练站入口（易道域族）。门户换域名后功能服务可能仍在原域，故与站点地址分开配置。
const trainingBase = (process.env.PORTAL_TRAINING_URL || 'https://training.gdyidao.cn').replace(/\/+$/, '')

// ICP 备案号随域名变化：当前为 hrwai.cn 的备案号（2026-10 完成备案）；
// 需要临时切换域名时可经 PORTAL_ICP 覆盖，留空则不输出备案信息。
const icp = process.env.PORTAL_ICP ?? '粤ICP备2026161235号-1'

export default defineNuxtConfig({
  // 与 wrangler.jsonc 的 compatibility_date 保持一致；>= 2026-08-04 时 Workers 默认启用 Node 兼容。
  compatibilityDate: '2026-11-29',

  // Cloudflare Workers + Workers Static Assets。入口、ASSETS 绑定与兼容 flags 由 Nitro 生成到
  // .output/server/wrangler.json，根 wrangler.jsonc 不重复声明这些字段。
  nitro: {
    preset: 'cloudflare_module',
    cloudflare: {
      deployConfig: true,
      nodeCompat: true
    }
  },

  hooks: {
    'nitro:init'(nitro) {
      nitro.hooks.hook('compiled', async () => {
        // Cloudflare 会拼接所有命中的 _headers 规则，Nitro 自动生成的 routeRules 头会与手写静态规则
        // 叠出多个 Cache-Control。静态资源缓存以 public/_headers 为唯一来源，构建末尾覆盖产物。
        const staticHeaders = await readFile(resolve(nitro.options.rootDir, 'public/_headers'), 'utf8')
        await writeFile(resolve(nitro.options.output.publicDir, '_headers'), staticHeaders)
      })
    }
  },

  modules: ['@nuxtjs/sitemap', '@nuxtjs/robots'],

  ssr: true,

  // 首页区块按原组件名自动导入。
  components: [
    { path: '~/components/home', pathPrefix: false },
    '~/components'
  ],

  // ===== 站点 URL（site-config：sitemap/robots/canonical 解析统一来源） =====
  site: {
    url: siteUrl
  },

  // ===== 运行时配置（部署时经环境变量覆盖） =====
  // NUXT_API_INTERNAL_BASE    SSR 直连后端的地址（dev 默认本机 8080）
  // NUXT_API_PROXY_TIMEOUT_MS 门户代理等待上游响应的毫秒数（默认 8000，超时 504）
  // PORTAL_SITE_URL           canonical/OG/sitemap 使用的站点地址（如 https://www.hrwai.cn）
  // PORTAL_TRAINING_URL       训练站入口（缺省 https://training.gdyidao.cn）
  // PORTAL_ICP                页脚 ICP 备案号；缺省为当前站点备案号
  // NUXT_PUBLIC_BAIDU_VERIFICATION  百度站长验证码，留空则不输出验证 meta
  runtimeConfig: {
    apiInternalBase: process.env.NUXT_API_INTERNAL_BASE || 'http://127.0.0.1:8080',
    // 回源鉴权 token（票 FL#1746）：/api 代理回源时带 X-Origin-Token，源站 nginx 只有
    // 在 token 命中时才采信 EO-Connecting-IP（真实客户端 IP）。留空 = 不带该头，
    // 源站会退回「按边缘节点取 IP」的旧行为（不会更糟，但 IP 仍不是用户）。
    apiOriginToken: process.env.NUXT_API_ORIGIN_TOKEN || '',
    // 同源代理的超时；构建期先归一化，运行时部署仍可经 NUXT_API_PROXY_TIMEOUT_MS 覆盖。
    apiProxyTimeoutMs: resolveProxyTimeoutMs(process.env.NUXT_API_PROXY_TIMEOUT_MS),
    public: {
      siteUrl,
      trainingBase,
      icp,
      baiduVerification: '',
      localDemo: false,
      productCatalog: false
    }
  },

  // ===== SEO：sitemap / robots（站点地址统一来自 site.url，见上方 site 配置） =====
  // sitemap 源路由位于 /__portal__/ 命名空间：/api/** 由代理中间件转发后端，避免劫持
  sitemap: {
    sources: ['/__portal__/sitemap-urls'],
    cacheMaxAgeSeconds: 60,
    autoLastmod: true
  },
  robots: {
    sitemap: '/sitemap.xml'
  },

  // 全站使用系统字体。首页标题按语言预加载精简的自托管字形。
  css: [
    '@fontsource/space-grotesk/latin-400.css',
    '@fontsource/space-grotesk/latin-500.css',
    '@fontsource/space-grotesk/latin-700.css',
    '~/assets/css/hero-fonts.css',
    '~/assets/css/design-tokens.css',
    '~/assets/css/global.css',
    '~/assets/css/markdown.css',
    '~/assets/css/catalog.css'
  ],

  // ===== 混合渲染策略 =====
  routeRules: {
    '/product/**': { headers: { 'Cache-Control': 'no-store' } },
    '/en/product/**': { headers: { 'Cache-Control': 'no-store' } },
    '/ru/product/**': { headers: { 'Cache-Control': 'no-store' } },
    '/products/**': { headers: { 'Cache-Control': 'no-store' } },
    '/en/products/**': { headers: { 'Cache-Control': 'no-store' } },
    '/ru/products/**': { headers: { 'Cache-Control': 'no-store' } },
    '/robots.txt': { prerender: true }
  },

  // ===== 类型检查 =====
  typescript: {
    strict: true
  },

  // ===== 构建 =====
  vite: {
    // @vue/devtools-core、marked 属于运行时才首次解析的依赖。Vite 在运行时发现新依赖
    // 会重新预构建并整页刷新，因此把这些入口显式预打包。
    optimizeDeps: {
      include: [
        '@vue/devtools-core',
        'marked'
      ]
    },
    build: {
      // rolldown-vite 用 lightningcss 压缩 CSS，会把 max-width: 767px 编译成 range 语法
      // (width<=767px)——旧浏览器/WebView（Chrome<104、部分国产内核）不支持 →
      // 媒体查询全部失效（移动端完全不适配）。关闭 CSS 压缩，保留传统 max-width 语法。
      cssMinify: false
    }
  }
})
