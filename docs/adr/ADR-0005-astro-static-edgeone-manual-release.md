# ADR-0005：Astro 静态优先 + EdgeOne Makers 与管理员手动重建

- 状态：已接受并已投入生产（2026-12-24：EdgeOne Makers 生产分支切换为 `main`，`www.hrwai.cn` 域名 DNS 已接入）
- 日期：2026-12-24
- 关联：取代 ADR-0004（Cloudflare Workers）；修订 ADR-0001（独立门户与 Nuxt 混合渲染）与 ADR-0003（首屏与缓存分层）
- 关联规格/工单：GitHub #86、#87–#92

## Context

官网此前以 Nuxt 4 + Nitro Node SSR 部署在腾讯云 EdgeOne Makers 免费版，页面与 API 代理运行在 Cloud Functions 中。Cloud Functions 的内存时长（执行时间 × 内存规格，包含等待外部 I/O）累计达到 5.06 万 GB-s，超过免费版 5 万 GB-s 配额并触发功能暂停；调用次数并未先耗尽。作为过渡，仓库一度切换到 Cloudflare Workers（ADR-0004）。

现在决定迁回 EdgeOne，并同时解决两个根因：

1. **运行期不要 Node Cloud Functions**：公开页面、读接口、静态索引与媒体都应由静态托管/CDN 直接提供，Cloud Functions GB-s 目标为 **0**。
2. **发布要可控**：免费版 EdgeOne 只有 500 次部署额度，不能在每次产品/内容保存或发布后自动触发构建。内容可以在后台批量保存、上架、下架与修改，官网只在管理员明确点击时生成并切换新版本。

产品、精选内容与案例的公开数据需要一份可校验的构建快照；搜索、筛选、分页等查询态需要静态索引；页面仍需 SSR 级完整首屏 HTML、三语 URL 与 SEO；询盘与阅读量计数必须保留实时写入。

## Decision

1. **Astro 7 静态优先**：`astro.config.mjs` 使用 `output: 'static'` 与目录式构建，不配置 SSR adapter。交互保留为 `@astrojs/vue` islands（导航、轮播、统计、目录搜索/筛选、产品详情/图库、询盘、归档、文章目录/主题/灯箱、docx 预览、案例/方案）；不使用整页客户端路由或 Nuxt 自动导入。Node.js 构建环境要求 `>=22.23.4`，EdgeOne 构建使用预装版本 `24.5.0`（`edgeone.json`）。
2. **构建期快照与 fail-closed**：构建首先从公开 API 拉取产品清单/详情、精选内容和案例所需数据，形成带版本的快照并经 schema 校验；生产构建在接口不可达、数据非法或无法枚举必需页面时直接失败，保留 EdgeOne 上一次成功部署，不发布降级空站。CI 与本地 fixture 构建使用固定快照，不访问真实后端。
3. **静态交付与静态查询索引**：构建期生成全部有效路由的三语静态 HTML（首页、资讯归档/分类、文章、产品总览/分类/深层分类/旧分组/详情、案例与方案列表/详情）、`sitemap.xml`、`robots.txt`、静态 `404.html`、根路径兜底 `index.html` 与运行期查询索引 `indexes/*.json`（products / featured-zh/en/ru / cases）。浏览器搜索、筛选、分页读取静态索引并更新 URL query；不再请求任何公开读 API。站点配置与构建路由清单不进入公开索引（构建校验改用 `sitemap.xml` 覆盖路由）。后端返回的媒体 URL 解析为可直接访问的 CDN 或公开 HTTPS 绝对地址，不代理 `/static/**` 或产品图片。
4. **运行期只保留两个写接口与窄中间件**：
   - `POST /api/portal/inquiries`（同源 JSON、体积限制、剥离客户端同名头后注入部署环境 token、保留上游状态码含 429、no-store，不记录询盘个人信息）；
   - `POST /api/featured-content/:id/view`（仅正整数文章 id 的 POST 计数代理，no-store）；
   - 其余 Edge Functions 清除，不保留通用 `/api/**` 或 `/static/**` 代理或任何公开读接口代理；Edge Functions 使用独立额度，目标为 Cloud Functions GB-s 0。
   - 根 `middleware.ts` 仅做 `/` 的语言协商 302（Cookie → Accept-Language → 地区，`private, no-store` + `Vary: Accept-Language, Cookie`，保留 query）和依赖 query 的旧产品分类 `?category=mall-c152` 301。确定性路径重定向（隐藏资讯分类、旧 `mall-c152` 合并路径）与缓存/头规则放在 `edgeone.json`；无中间件时静态 `index.html` 做语言兜底跳转。
5. **管理员手动发布，取消自动重建**：公开数据变化（产品上架/下架/发布修改、删除已上架产品、精选内容发布/删除/定时到点、案例上下架等）只在 `portal-backstage` 同一数据库事务中标记“官网待更新”；草稿保存、翻译确认、阅读量、询盘不标记。不实现发布后自动 WebHook、自动防抖或自动重试。后台仅新增 `POST /api/admin/portal/rebuild`：拥有独立官网发布（`release`）权限的管理员可调用，携带 `expected_data_version` 乐观校验与可选 `force`；迁移会给旧的六项全权限管理员补齐该权限，其他管理员仍可读取发布状态但不能触发。默认冷却 10 分钟（`PORTAL_DEPLOY_COOLDOWN_SECONDS`）、WebHook 超时（`PORTAL_DEPLOY_TIMEOUT_SECONDS`）；`PORTAL_DEPLOY_WEBHOOK_URL` 只从部署环境变量读取并视为 bearer secret（不写日志、不入库、不返回前端）；仅 2xx 视为已受理。冷却期重复点击返回“构建已受理/处理中”且不重复调用 WebHook；无待更新且非强制不调用；WebHook 失败保留待更新并记录脱敏错误，可在冷却后重试/强制重试。首版不轮询构建状态，界面只表示“已提交构建”。
6. **环境变量与仓库清理**：构建期使用无框架前缀的 `PORTAL_SITE_URL`（必填）、`PORTAL_SNAPSHOT_MODE`、`PORTAL_API_BASE`、`PORTAL_MEDIA_BASE`、`PORTAL_TRAINING_URL`、`PORTAL_ICP`、`PORTAL_BAIDU_VERIFICATION`、`PORTAL_SNAPSHOT_TIMEOUT_MS`；运行期 Edge Functions 使用 `PORTAL_API_BASE` 与 Secret `PORTAL_API_ORIGIN_TOKEN`；不再读取 `NUXT_*`。移除 Nuxt / Nitro / Vue Router / Nuxt SEO / test-utils / Wrangler / ofetch 依赖、旧 Nuxt 页面/server/composables/组件/工具兼容 re-export、Cloudflare `wrangler.jsonc`、`.dev.vars.example`、`public/_headers` 等配置与源码。保留并更新 hero 字体生成脚本与入库生成物（`public/fonts/hero/*`、`assets/css/hero-fonts.css`、`config/heroTitleFonts.ts`）；vitest/tsconfig 切换到 Astro 与纯 Vitest 配置；CI 使用 fixture 构建、单测、Astro+Edge 类型检查、`verify-astro-dist.mjs` 产物边界检查与生成物漂移检查。
7. **部署与回滚**：`edgeone.json` 作为唯一 EdgeOne 配置：`npm ci` 安装、`npm run build && node scripts/verify-astro-dist.mjs` 构建、`./dist` 输出、Node `24.5.0`。迁移与切流稳定前保留现有线上部署与 DNS 回滚路径；本仓库仅按迁移完成清理仓库内旧配置，不删除线上回滚手段。

## Consequences

- 正常访问不再触发 Cloud Functions；Cloud Functions GB-s 目标为 0，静态资源由 CDN 缓存直接服务，页面首屏是完整静态 HTML，SEO/爬虫读取完整内容。
- 内容更新时延从自动周期刷新变为**管理员手动发布的分钟到小时级**；这是为守住 500 次免费部署额度的有意取舍。每次受理的重建消耗一次部署，管理员应批量处理内容后再点击一次；失败不丢发布意图。
- 构建期间旧静态部署继续服务；新部署成功时页面、静态索引、sitemap 与下架结果一起切换。生产平台侧的真实 CDN 缓存、部署切换与失败保留行为以 EdgeOne Makers 控制台和线上实测为准。
- Edge Functions 实际路由与 Secret 注入、中间件与 `edgeone.json` redirects/headers/caches 在边缘的生效顺序、静态 404 平台状态、真实用量（Cloud Functions 0、Edge Functions 调用次数与 CPU 在免费额度 30% 内）以及真实后端快照构建，均在生产控制台、部署记录和线上实测中验证；仓库 CI 仅覆盖 fixture、单测、类型检查与静态产物边界。
- 本 ADR 取代 ADR-0004 的 Cloudflare Workers/Workers Cache 部署方案；修订 ADR-0001：独立仓库、URL 形状与阅读量语义保留，Nuxt 混合渲染、Nitro 代理与 SWR 不再适用；修订 ADR-0003：首屏关键 CSS 内联与 hero 字体异步/子集化结论保留，Nuxt 专属的 `/_nuxt/*` 缓存分层与 SWR 规则由 Astro `/_astro/*` 与 `edgeone.json` 的 HTML 可重新验证缓存取代。
