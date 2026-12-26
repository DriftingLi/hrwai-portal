# EdgeOne 运行期与部署边界

官网交付物保持 **Astro 7 纯静态**：`astro.config.mjs` 使用 `output: 'static'`，不配置适配器，构建产物 `dist/`
只包含静态文件与 `indexes/*.json`，不含 Node.js SSR / Nitro / Cloud Functions 入口，也不含 Cloudflare
`_headers` / `_worker.js` / `_routes.json` 或旧 Nuxt 产物（`scripts/verify-astro-dist.mjs` 在构建后强制检查）。运行期只保留两类计算：

- `edge-functions/`：两个写接口的 Edge Functions（V8 运行时，非 Node.js）；
- 根 `middleware.ts`：根路径语言协商与 query 型旧产品筛选跳转（V8 运行时）。

公开读接口、静态索引、图片/字体/媒体均直接走静态托管与 CDN，不经过任何云函数。

## 二手设备回收

三语回收页和已发布的回收案例均为静态内容。选择照片时只在本地预览和压缩，提交时通过
`PORTAL_API_BASE` 指向的独立 Go 服务一次上传，路径为 `POST /api/portal/buyback/photos`。
这个跨域请求不携带 Cookie 或回源密钥，不在门户注册对应函数。需先发布后台、核对
`BUYBACK_ORIGINS` 包含官网来源，再构建官网。上传基址必须为可公开访问的独立 HTTPS API 域名。
取得一次性凭据后，申请走既有同源询盘 POST，JSON 仅含线索和凭据，不含图片。无照片时跳过直传。
后台保存与跟进不会触发官网重建。需在案例编辑中启用“回收页展示”，审核发布后再手动重建。

本地 `npm run dev:fixture` 配合 `127.0.0.1:8080` 上的 Go 服务，开发服务器仅代理询盘，照片直接到该端口。
Go 服务的 `BUYBACK_ORIGINS` 需包含 `http://127.0.0.1:4321`。未配置 API 的纯静态 fixture 构建隐藏上传控件。

## Edge Functions

| 入口文件 | 对外路由 | 行为 |
| --- | --- | --- |
| `edge-functions/api/portal/inquiries.ts` | `POST /api/portal/inquiries` | 同源 JSON 询盘代理；请求体上限 16 KiB（与后端一致） |
| `edge-functions/api/featured-content/[id]/view.ts` | `POST /api/featured-content/:id/view` | 仅正整数文章 id 的阅读量计数代理 |

`edge-functions/_lib/portal-proxy.ts` 是被两个入口导入的共享内部模块；`_` 前缀目录/文件不会生成路由。
入口同时导出命名 `onRequest` 与默认导出，便于平台识别。运行时限制：仅使用 Web 标准 API，
不引入 Node.js 内置模块、npm 包、`process.env`、`new Headers()` 或 `Response.json()`。

### 请求与响应边界

- 方法与路径白名单：非 `POST` 返回 `405` + `Allow: POST`；非约定路径返回 `404`；所有响应均带 `Cache-Control: no-store`。
- 询盘只接受同源请求：存在 `Origin` 时必须与请求 URL 同源，`Sec-Fetch-Site` 若存在必须为 `same-origin`，否则 `403`；
  `Content-Type` 必须为 `application/json`（允许带 charset 参数），否则 `415`；
  超过 16384 字节（含先检查 `Content-Length`、流式读取时再次计数）返回 `413`；非法 JSON / 非对象返回 `400`。
  字段格式与限流仍由后端校验，后端的 `400`/`429` 状态与响应体原样透传。
- 回源请求不转发任何浏览器请求头（Cookie、Authorization、自定义头、客户端伪造的 `X-Origin-Token` 一律丢弃），
  只重建最小请求头，并用部署环境中的 `PORTAL_API_ORIGIN_TOKEN` 注入 `X-Origin-Token`。
- `PORTAL_API_BASE` 与 `PORTAL_API_ORIGIN_TOKEN` 均从 `context.env`（EdgeOne Makers 控制台环境变量 / Secret）读取；
  两者先去除首尾空白，基址再去除尾斜杠（`https://api.example.com///` 归一为 `https://api.example.com`）。
  归一后任一缺失或非法（基址非绝对 http(s) 地址、带凭据/查询串/片段；token 为空或含内部空白/控制字符等）
  返回脱敏 `503`，不会回源。
- 回源使用 `redirect: 'manual'` 与超时控制（默认 8000 ms）；上游返回的任何状态码与响应体都原样保留
  （含 `429`，并保留 `Retry-After`），但上游缓存头会被覆盖为 `no-store`；网络失败返回脱敏 `502`，超时返回脱敏 `504`。
- 错误响应为脱敏 JSON（`{ code, message }`），不包含上游地址、token、异常信息；处理器不写任何日志，询盘个人数据不会进入日志。

### 运行期环境变量（仅 Makers 控制台 / Secret）

| 变量 | 必填 | 说明 |
| --- | --- | --- |
| `PORTAL_API_BASE` | 是 | 回源后端基址（绝对 http(s) URL，可带路径前缀；首尾空白忽略、尾斜杠归一化去除）；运行期与构建期同名但分别配置 |
| `PORTAL_API_ORIGIN_TOKEN` | 是（Secret） | 回源鉴权 token；首尾空白忽略，内部必须只含可见 ASCII；仅注入到回源请求头 `X-Origin-Token`，不进入静态产物与浏览器 |

未配置时两个写接口都会安全失败（503），不会把未鉴权请求发到后端。

## 根中间件 `middleware.ts`

`config.matcher` 是精确路径白名单，仅包含 `/` 与 3 个旧目录路径 × 3 种语言（含尾斜杠变体），不使用通配符：

- `GET`/`HEAD` `/`：按 Cookie `portal_locale` → `Accept-Language` → `geo.countryCodeAlpha2` 协商语言，
  返回 `302` 到 `/zh`、`/en` 或 `/ru`，保留查询串；响应头 `Cache-Control: private, no-store`、`Vary: Accept-Language, Cookie`。
- `GET`/`HEAD` 上述旧目录路径且 `?category=mall-c152`（仅单个值）：返回 `301` 到对应语言的
  `/{locale?}/products/attachments-accessories/mall-c151`，保留其余查询参数并移除 `category`。
- 其他路径/方法直接 `next()`；无匹配时中间件不会执行。

中间件不可用时，`src/pages/index.astro` 生成静态兜底 `dist/index.html`：页面内联脚本按同样的 Cookie →
`navigator.languages` 规则在浏览器端跳转（无地区信息时默认 `en`，与 `negotiateLocale` 的无信号默认一致），
并始终提供三语可点击链接；页面标记 `noindex, follow` 且不输出 hreflang。

## `edgeone.json` 配置说明

- 构建/输出：`buildCommand` 为 `npm run build && node scripts/verify-astro-dist.mjs`（`prebuild` 会先运行
  `npm run gen:hero-fonts` 重建 hero 字体子集生成物，并运行 `npm run gen:body-fonts` 从 `misans` 生成
  按需加载的中文正文样式 `/fonts/body/misans.css` 与对应 woff2 切片）；`installCommand` 为 `npm ci`；
  `nodeVersion` 为 `24.5.0`（与 CI 的 Node 24.5.0 矩阵一致；`package.json` engines 为 `>=22.23.4`）；
  `outputDirectory` 为 `./dist`。构建后校验脚本确保 `dist/` 含 `index.html`、`404.html`、`sitemap.xml`、
  `robots.txt`、百度验证文件、三语首页与资讯/产品/案例/方案入口、运行期索引 `indexes/products.json`、
  `indexes/featured-zh/en/ru.json`、`indexes/cases.json`，且 `sitemap.xml` 里枚举的每条路由都有对应静态 HTML；
  同时禁止 `site.json` / `routes.json` 等非运行期索引进入产物（站点/后端配置不对外输出），并禁止 `server`、`cloud-functions`、`functions`、`edge-functions`、
  `_worker.js`、`_nuxt`、`_headers`、`_redirects`、`_routes.json`、`wrangler.jsonc`、`.mjs` 非 `_astro` 脚本以及
  `__NUXT__` / `/_nuxt/` / `cloudflare_module` 等遗留标记出现在产物中。
  同时校验 `dist/fonts/body/misans.css` 含 MiSans Regular/Demibold 且引用的 woff2 切片齐全，
  初始 HTML 不静态链接该样式表或内联这两个字重（只允许 deferred/module 加载器引用它）。
  此外还包含两类产物完整性校验：本地 `/images/...` 图片存在性校验（读取
  `dist/indexes/products.json` 校验所有以 `/images/` 开头的 `image` / `images` 路径在 `dist/` 中存在，并抽取
  HTML 中 `<img src="/images/...">` 本地地址、忽略 query/hash 后检查对应 `dist` 文件存在，缺失即失败并非零退出）；
  以及 sitemap `<loc>` 与对应页面 `<link rel="canonical">` 的 `href` 一致性校验（不一致即失败）。
- 静态重定向 `redirects`（仅路径型，不匹配 query）：
  - 隐藏资讯分类：`/news/exam`、`/news/notice`（含尾斜杠）→ `/news`，`302`；
  - 确定性旧产品分类（`mall-c152` 合并入 `attachments-accessories/mall-c151`，含三语前缀与尾斜杠）：
    `/products/attachments-accessories/mall-c152`、`/products/mall-c152` → `/{locale?}/products/attachments-accessories/mall-c151`，`301`。
  - 依赖 query 的 `?category=mall-c152` 兼容只在根中间件中处理，不写入静态 redirects。
- 响应头 `headers`（规则按路径集合互不重叠，不依赖平台对多条命中规则的先后顺序；未使用 `/*` 或 `/*.html` 兜底规则，
  以免覆盖函数响应头或与语言前缀规则重叠。契约测试逐条校验任意两条规则不重叠，并校验 `enumerateStaticRoutes` 的
  每条路由及其 `/index.html` 文档恰好命中一条 HTML 重新验证规则）：
  - `/`：`Cache-Control: private, no-store` + `Vary: Accept-Language, Cookie`；
  - `/api/*`：`Cache-Control: no-store`（与 Edge Functions 自身响应头一致，双重保证）；
  - `/_astro/*`：`public, max-age=31536000, immutable`（构建产物带内容哈希）；
  - `/fonts/*`、`/images/*`：`public, max-age=86400, stale-while-revalidate=604800`（`/fonts/body/misans.css` 由中文页面首屏后注入，不阻塞渲染）；
  - HTML 页面路径（`/buyback`、`/buyback/*`、`/zh`、`/zh/*`、`/en`、`/en/*`、`/ru`、`/ru/*`、`/news`、`/news/*`、`/products`、`/products/*`、
    中文产品详情前缀 `/product/*`、`/content/*`、`/cases`、`/cases/*`、`/solutions`、`/solutions/*`，以及静态文件
    `/index.html`、`/404.html`、`/baidu_verify_codeva-XN3yApWheb.html`）、
    静态索引 `/indexes/*`、`/sitemap.xml`、`/robots.txt`：`public, max-age=0, must-revalidate`（可重新验证，部署后立即生效）。
  - 所有 header key/value 满足平台限制（key 仅字母数字与 `-`，value ASCII 且 1–1000 字符），条目数 ≤ 30。
- 边缘缓存 `caches`：`/_astro/*` 为 31536000 秒，`/fonts/hero/*`、`/fonts/body/*`、`/images/*` 为 86400 秒，
  保留这 4 条长 TTL 静态资源缓存规则。线上实测 EdgeOne CDN 会对带 `max-age=0, must-revalidate` 的 HTML/索引
  仍返回 `EO-Cache-Status: Cache Hit`（且响应客户端 `Cache-Control: no-cache`），仅靠响应头无法避免边缘节点在
  TTL 内直接命中旧副本；因此 `caches` 对上述全部 HTML 路径、`/indexes/*`、`/sitemap.xml`、`/robots.txt`、
  百度验证文件以及根兜底 `/` 显式配置 `cacheTtl: 0`，禁止 TTL 内直接命中，配合原有响应头（`public, max-age=0, must-revalidate`，
  根路径 `/` 为 `private, no-store`）每次回源重新验证。所有 `caches` 规则的 `source` 两两不重叠，且不设置宽泛的 `/*` 或 `/api/*` 缓存规则。

## 静态端点与页面

- `src/pages/sitemap.xml.ts` → `dist/sitemap.xml`：使用与页面相同的构建快照调用 `src/seo/sitemap.ts` 生成；
- `src/pages/robots.txt.ts` → `dist/robots.txt`：`User-agent: *` / `Allow: /` / `Sitemap: <PORTAL_SITE_URL>/sitemap.xml`；
- `src/pages/index.astro` → `dist/index.html`：根路径静态兜底跳转页；
- `src/pages/404.astro` → `dist/404.html`：静态 404 页（`noindex, nofollow`，三语首页与产品/资讯入口）。

## 管理员手动发布与生产边界

- 内容变化只在 `portal-backstage` 标记“官网待更新”；**不会**在保存、上架、下架、发布或定时到点时自动调用构建
  WebHook。只有拥有官网发布（`release`）权限的管理员可调用 `POST /api/admin/portal/rebuild`（`expected_data_version` 乐观校验、可选
  `force`、默认 10 分钟冷却）才会向 `PORTAL_DEPLOY_WEBHOOK_URL` 发起一次带超时的 POST，2xx 视为已受理；
  冷却期重复点击、无待更新且非强制、WebHook 失败/超时都不消耗新的部署。
- 成功受理仅表示“已提交构建”，首版不轮询 EdgeOne 构建状态；构建读取触发时后端数据库最新公开数据，构建期间
  若仍有新变化，“官网待更新”保持为真。构建失败时保留上一次成功部署，管理员在 EdgeOne 控制台查看构建结果后
  可在冷却后强制重试当前版本。
- 每次受理的重建消耗一次 EdgeOne 免费部署额度（500 次）；代码推送部署与内容手动重建相互独立。
- 生产已切换为 EdgeOne Makers 的 `main` 分支，`www.hrwai.cn` 域名 DNS 已接入；本仓库不再保留旧 Cloudflare/Nuxt 配置。生产回滚与发布状态以 EdgeOne Makers 控制台的部署记录为准。
- 管理后台配置项（`PORTAL_DEPLOY_WEBHOOK_URL` / `PORTAL_DEPLOY_COOLDOWN_SECONDS` / `PORTAL_DEPLOY_TIMEOUT_SECONDS`）见 portal-backstage 的 `deploy/example.env` 与 README。
- 代码与缓存配置（含 `edgeone.json`、构建校验脚本与静态图片恢复）变更在下一次正常代码部署后才生效（后台内容重建 WebHook 读取的是已部署分支代码，不会自动带上未部署的代码改动）。
  部署后可用无参数请求与带随机 query 的请求对比 `ETag` / `Age` / `EO-Cache-Status`（确认 HTML/索引不再出现 TTL 内 `Cache Hit` 旧副本），并抽查原破图 URL 返回 `200` 进行线上复核。

## 本地验证

```bash
npm ci
npm test                                # 全量单测（含 Edge/中间件/配置/仓库边界契约）
npm run typecheck                       # Astro/Vue/TS 检查 + Edge Functions/根中间件的严格 TS 检查
npm run build:fixture                   # fixture 快照静态构建（不访问真实后端；pre 钩子重建 hero 字体）
node scripts/verify-astro-dist.mjs      # 检查 dist 路由/关键静态文件与无服务端/Nuxt/Cloudflare 边界
git status --porcelain -- config/heroTitleFonts.ts assets/css/hero-fonts.css public/fonts/hero
                                        # 应无输出：生成物与仓库一致
```

GitHub Actions 运行与本地相同的等价校验（fixture 快照、单测、类型检查、静态产物边界与生成物漂移），
不访问真实后端、不注入 Makers Secret，也不触发 Makers 部署。EdgeOne 平台侧的实际行为——Edge Functions 路由与
Secret 注入、中间件与 `edgeone.json` redirects/headers/caches 的生效顺序、静态 404、真实 CDN 缓存与部署切换、
真实用量及生产后端快照构建——以 Makers 生产控制台、部署记录和线上实测为准；生产分支为 `main`，`www.hrwai.cn`
域名 DNS 已接入。

`.env.example` 只列 `PORTAL_*` 占位；真实 `PORTAL_API_ORIGIN_TOKEN` 只配置在部署环境（Makers 控制台 / Secret），
不要提交、不要打印到日志或放入任何 `PUBLIC_`/前端可见配置。
