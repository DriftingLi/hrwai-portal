# ADR-0004：迁移到 Cloudflare Workers 与 Workers Cache

- 状态：**已取代（Superseded by ADR-0005）**——Cloudflare Workers 仅为过渡方案，当前方向为 Astro 静态优先 + EdgeOne Makers 手动发布
- 日期：2026-12-21
- 关联：ADR-0001（独立门户与混合渲染）、ADR-0003（首屏与静态资源缓存）、ADR-0005（取代本决策）

> 2026-12-24 注：本决策已被 [ADR-0005](ADR-0005-astro-static-edgeone-manual-release.md) 取代。以下内容仅作历史记录，当前构建、部署与发布流程不再使用 Cloudflare Workers、Workers Cache、`_headers` 或 Wrangler。

## Context

门户原先部署到腾讯云 EdgeOne Pages：Nitro 输出 Node standalone，`edgeone.json` 管理静态缓存，平台自己的根 `middleware.ts` 使用 `geo.countryCodeAlpha2` 做语言兜底，HTML 用 Nitro `routeRules.swr`。迁移到 Cloudflare Workers 后，这些能力不再由原平台提供；Workers Cache 开启时，没有显式缓存头的 GET 200 还会被启发式缓存，动态页面和代理接口不能保持“什么都不写”。

## Decision

1. **单一 Worker + Static Assets**：Nuxt/Nitro 使用 `cloudflare_module` 预设，开启 `deployConfig` 和 `nodeCompat`。入口、`ASSETS` 绑定与兼容 flags 只由 Nitro 写进构建产物；根 `wrangler.jsonc` 只声明名称、兼容日期、可观测性、Workers Cache 与运行期 vars。Wrangler 固定为支持项目 Node 下限且支持 Workers Cache 的版本。
2. **边缘缓存取代进程内 SWR**：页面不在 Nitro isolate 内用 `swr` 缓存，也不把公共头提前写进 `routeRules.headers`（错误响应会残留边缘指令）。只对 GET/HEAD、状态 200/304 且命中页面白名单的渲染结果写头：浏览器 `Cache-Control: public, max-age=0`，边缘专用 `Cloudflare-CDN-Cache-Control: public, max-age=N, stale-while-revalidate=N×5, stale-if-error=86400`（N 为 60 或 600）。浏览器每次重新验证；Cloudflare 在 N 秒内直接命中，过期先回旧页并后台刷新，源站故障最多保留一天旧页。边缘头不使用会关闭 SWR 的 `s-maxage` 或 `must-revalidate`。
3. **默认不缓存**：服务端中间件在请求开始时给响应同时打上 `Cache-Control: no-store` 与 `Cloudflare-CDN-Cache-Control: no-store` 基线，页面渲染插件只覆盖白名单成功页面；Nitro 错误处理即使把浏览器头改写为 `no-cache`，边缘专用头仍保持 `no-store`。`/api/**`、`/static/**` 代理在发送前删掉上游 CDN 缓存头并强制两个头均为 `no-store`；只有 `/sitemap.xml` 跳过基线并保留 sitemap 模块自己的公共缓存头。
4. **Worker 内语言兜底**：Nitro 服务端中间件从 `event.context.cf.country`（来源 `request.cf.country`）读取国家，传给既有的 `negotiateLocale`。优先级仍是 Cookie → `Accept-Language` → 国家 → 英文。EdgeOne 专属根 `middleware.ts` 只保留作回退。
5. **静态资源规则迁到 `_headers`**：哈希化的 `_nuxt` 与站点字体一年 immutable，`_nuxt/builds` 每次校验，hero 字体与图片一天加一周 SWR。Cloudflare 会拼接所有命中规则，因此窄的 `_nuxt/builds` 规则先 `! Cache-Control` 再赋值；Nitro 构建末尾用 `public/_headers` 覆盖生成的静态头文件，防止重复值。
6. **环境分层**：`PORTAL_SITE_URL` 等继续作为构建期输入；`NUXT_API_INTERNAL_BASE`、`NUXT_API_ORIGIN_TOKEN` 等由 Worker vars/secrets 提供。Worker 只能回源到可达的 HTTPS 入口，原 `x-origin-token` 回源鉴权继续保留。

## Consequences

- Workers Cache 按 Worker 版本隔离；新部署缓存归零，后台内容发布后的可见时延仍由页面 TTL 决定（归档 60 秒、内容详情 600 秒）。产品列表与详情保持实时不缓存。
- 静态资源交付不再依赖 EdgeOne，旧 `edgeone.json`、根 `middleware.ts` 在切流稳定后删除。
- 回源网络和大陆访客时延是上线门槛而不是代码问题：先在未切 DNS 的预览 Worker 上实测真实后端、Workers Cache 命中与 CPU，再决定是否切流；EdgeOne 原部署在确认前保留作回退。
- `npm run preview:cf` 的 workerd 可验证响应头、代理、静态规则与错误兜底；Workers Cache 的真实 `MISS/HIT/REVALIDATED` 行为必须在已部署的预览 Worker 上验证。
