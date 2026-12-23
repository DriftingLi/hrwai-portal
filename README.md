# 工程车之家官网（HRWAI Portal）

独立 Nuxt 4 应用，提供中、英、俄文首页、产品目录及详情、资讯归档及文章详情。门户从 `../FL` 对应服务读取公开资讯，通过 `language` 参数选择语言。

## 技术栈

Nuxt 4 + TypeScript + Nitro（`cloudflare_module`）+ Workers Static Assets + Vitest + marked（服务端 Markdown 渲染）

## 环境变量

变量分两类：`PORTAL_*` 在 Nuxt 构建时读取并固化到站点配置；带 `NUXT_` 前缀的由 Nitro runtimeConfig 在 Worker 运行时读取。

### 构建时（Workers Builds 构建环境或本地构建命令）

| 变量 | 必填 | 说明 |
| --- | --- | --- |
| `PORTAL_SITE_URL` | 构建必填 | canonical / OG / sitemap 使用的 www 站点地址（如 `https://www.hrwai.cn`）。未配置时 `npm run build` / `npm run generate` 直接失败（本地 `npm run dev` 不受影响）。裸域会自动补 `www.` |
| `PORTAL_TRAINING_URL` | 否 | 训练站入口，缺省 `https://training.gdyidao.cn` |
| `PORTAL_ICP` | 否 | 页脚 ICP 备案号，缺省为 `粤ICP备2026161235号-1`；设为空则不输出 |

站点地址不要在运行时用 `NUXT_PUBLIC_SITE_URL` 覆盖（会绕过 www 归一化，且 sitemap 的站点配置是构建期结果）；改域名必须重新构建。

### 运行期（Wrangler vars / secrets，本地放 `.dev.vars`）

| 变量 | 必填 | 说明 |
| --- | --- | --- |
| `NUXT_API_INTERNAL_BASE` | 是 | SSR 与 `/api`、`/static` 代理直连 FL 后端的地址。本地可用 `http://127.0.0.1:8080`；部署到 Workers 后必须是 Cloudflare 出口可达的 HTTPS 入口，不能填 localhost、Docker 服务名或私网地址 |
| `NUXT_API_ORIGIN_TOKEN` | 否（secret） | 代理回源时注入 `X-Origin-Token`；留空则不带该头。只经 `wrangler secret put` / 控制台配置，不入库 |
| `NUXT_PUBLIC_BAIDU_VERIFICATION` | 否 | 百度站长平台验证码；留空不输出验证 meta |
| `NUXT_PUBLIC_PRODUCT_CATALOG` | 否 | 设为 `true` 时从 FL 读取已发布产品；缺省使用随站点部署的产品清单 |

本地可复制 `.dev.vars.example` 为 `.dev.vars`（已 gitignore）。`.env.example` 仅供普通 Node 开发命令参考，不参与 Worker 部署。

## 本地开发

```bash
npm install
# 启动 FL 后端（端口 8080）后：
npm run dev          # http://localhost:3000
npm test             # Vitest（数据访问层 seam）
npm run typecheck    # vue-tsc
```

## 构建与部署（Cloudflare Workers）

```bash
# 构建 SSR Worker + 静态资源到 .output/
PORTAL_SITE_URL=https://www.hrwai.cn npm run build

# 本地 workerd 预览（会重新构建）；先在 .dev.vars 配置后端
npm run preview:cf

# 部署（需要先登录 Wrangler 并配置好运行期 vars / secrets）
npm run deploy:cf
```

部署使用 Nitro 的 `cloudflare_module` 预设（不是 `cloudflare_pages`）：`nuxt.config.ts` 设置 `nitro.cloudflare.deployConfig` 与 `nodeCompat`，根 `wrangler.jsonc` 只保留 Worker 名称、`compatibility_date`、可观测性、Workers Cache 和运行期 vars。入口、`ASSETS` 绑定与 Node 兼容 flags 由 Nitro 生成到 `.output/server/wrangler.json`，**不要在根配置里重复写 `main`、`assets` 或 `compatibility_flags`**。根配置与 `nuxt.config.ts` 的兼容日期保持为同一个值（当前 `2026-11-29`，≥ `2026-08-04` 默认启用 Node 兼容）。

- `npm run gen:home-images`：从原图重新生成首页 About 与移动背景的轻量 WebP；产物已入库，只在调整原图或裁切配方时运行，来源与尺寸见 [`config/hero-images.md`](config/hero-images.md)。

使用 npm 锁定的 Wrangler 4.170.0，支持项目 Node 下限 `>=22.12.0`，并要求 Workers Cache 所需的 4.69.0+。Workers Builds 建议设置：构建命令 `npm run build`、部署命令 `npx wrangler deploy`、构建环境 `PORTAL_SITE_URL` 及 Node `>=22.12.0`；分步执行时不要选会再构建一遍的 `npm run deploy:cf`。沿用 Git 集成部署、设置生产 vars / secrets、首次部署前确认 Workers Paid（免费计划每次请求仅 10ms CPU，不适合完整 Nuxt SSR）。

旧 `edgeone.json` 与根 `middleware.ts` 是 EdgeOne 回退部署的遗留，Cloudflare 构建不读取；正式切流稳定后删除。

### 后端可达性与域名

- Worker 无法访问 `127.0.0.1`、Docker 内网或 RFC1918 地址。需把 FL 的 API 与 `/static` 通过 Tunnel、Workers VPC 或受保护公网入口暴露给 Worker，并把地址填入 `NUXT_API_INTERNAL_BASE`。
- 源站若需要真实访客 IP，应在 Cloudflare 回源路径上配置可信头；代理仍只在服务端注入 `x-origin-token`，并先删除浏览器伪造的同名头。
- 同源 `/api/**`、`/static/**` 代理默认拒绝：仅按 `server/utils/proxyPolicy.ts` 的门户公开调用/公开附件清单与方法转发，未列路径及方法在本地 404、不回源，也不放行内部/管理接口或路径穿越。代理等待上游的上限默认 8000ms，可经 `NUXT_API_PROXY_TIMEOUT_MS` 覆盖（小响应计至完整正文，受控媒体/静态图片流式响应计至响应头）；超时中止上游并返回结构化 504，其余上游失败仍为 502，错误与本地拒绝响应均为 `no-store`。
- `www.hrwai.cn` 绑定 Worker Custom Domain，裸域 `hrwai.cn` 用 301 归一到 www，保持 canonical 与 ICP 展示不变。
- 标准 Cloudflare 套餐走全球网络，后端与访客主要在中国大陆时需在上线前实测跨网回源与访问时延；要求大陆内加速时另行评估 Cloudflare 中国网络或保留 EdgeOne。

### 缓存策略

Workers Cache 在根 `wrangler.jsonc` 中通过 `cache.enabled: true` 开启。它按 Worker 版本隔离，控制面是 Worker 返回的响应头；**没有显式 `Cache-Control` 的 GET 200 会被启发式缓存**，因此动态路由必须明确策略。

| 范围 | 策略 |
| --- | --- |
| 三语首页、资讯归档、内容详情 | 页面成功渲染后由 Nitro `render:response` 插件写入 `Cache-Control: public, max-age=0`（浏览器每次重新验证）和 `Cloudflare-CDN-Cache-Control: public, max-age=N, stale-while-revalidate=N×5, stale-if-error=86400`；由 Workers Cache 在边缘缓存，首页、资讯归档、内容详情的 N 分别为 600、300、3600 秒，不再使用 Nitro 进程内 SWR |
| 产品详情与产品列表 | `Cache-Control: no-store`；后台模式下每次请求读取已发布记录 |
| `/` 语言协商 | `private, no-store` + `Vary: Accept-Language, Cookie`，不缓存 |
| `/api/portal/product-images/<UUID>` | 白名单内的公开图片 GET 200 浏览器缓存一小时、边缘一天，带查询参数或私有响应不缓存；只跟随公开图片 CDN 的短期签名跳转，不转发回源凭据 |
| 其他 `/api/**`、`/static/**` 代理 | 只转发白名单内的公开调用/附件与允许的方法，其余本地 404；清除上游 CDN 缓存头并强制 `no-store`（含本地拒绝与 502/504）；API 含询盘与阅读量等动态请求 |
| 未显式配置的页面、错误响应 | 服务端中间件给所有请求打上 `Cache-Control` 与 `Cloudflare-CDN-Cache-Control` 均为 `no-store` 的基线；页面缓存插件只对 GET/HEAD 的 200/304 白名单页面覆盖，Nitro 错误处理改写的 `no-cache` 不会解除边缘端的 `no-store` |
| `/sitemap.xml` | 由 sitemap 模块设置 `Cache-Control`（当前 60 秒），由 Workers Cache 按该头缓存 |
| 静态资源 | `public/_headers`：`_nuxt` 与站点字体哈希文件一年 immutable；`_nuxt/builds` 每次校验；hero 字体与图片一天 + 一周 SWR。构建末尾会用这份规则覆盖生成的 `_headers`，避免规则叠加出重复 `Cache-Control` |

### 页面与路由（当前实现）

| 路由 | 策略 | 说明 |
| --- | --- | --- |
| `/` | SSR 200，禁用共享缓存 | 国内推广链接直接使用 https://www.hrwai.cn/zh 。根路径按访客语言渲染，canonical 指向 `/zh`、`/en` 或 `/ru`：Cookie 优先，其次 `Accept-Language`，最后 Worker 的 `request.cf.country`（CN/HK/MO/TW 中文、RU 俄文，默认英文） |
| `/zh`、`/en`、`/ru` | SSR + 边缘缓存 600s | 后台模式的分类封面和统计由浏览器共用一次请求，案例在水合时加载，精选资讯接近可视区时加载 |
| `/__portal__/home-catalog` | 边缘缓存 600s | 仅缓存完整的公开统计和封面，部分失败时保留可用数据并禁用缓存 |
| `/news`、`/news/[category]`、`/en/news`、`/ru/news` | SSR + 边缘缓存 300s | 资讯归档、排序和分页 |
| `/content/[id]` 及 en/ru 版本 | SSR + 边缘缓存 3600s | Markdown 或 Word 详情；阅读量在水合后由浏览器计数 |
| `/products/**`、`/products/[category]/[sub]` 等及 en/ru 版本 | SSR；`no-store` | 产品分类页读取产品清单，不缓存 |
| `/product/{code}` 及 en/ru 版本 | SSR；`no-store` | 已发布产品详情，未上架或不存在返回 404 |
| `/solutions/**`、`/cases/**` 及其他未列路径 | SSR；默认 `no-store` | 未显式配置边缘缓存，保持动态渲染 |
| `/sitemap.xml` | 运行时缓存 60s | 收录三种语言的首页、产品类别、产品详情、资讯归档及已发布文章 |
| `/robots.txt` | 预渲染静态文件 | 搜索引擎规则及 sitemap 入口，由 Workers Static Assets 提供 |

启用产品后台时，先部署包含 `000094_portal_products` 迁移和 `/api/portal/products`、`/api/portal/products/{code}` 的 FL 后端，确认接口返回原有 57 款产品，再设置 `NUXT_PUBLIC_PRODUCT_CATALOG=true` 并重新部署门户。通过 FL 的「角色权限」给运营账号分配「官网产品管理」，再在「官网产品」验证一次上架与下架。

产品分类在 FL 的 `backend/internal/portalproduct/taxonomy/` 维护。新增分类只写进本仓库的分类快照不够，必须同步到 FL 后端；调整后按清单版本合并 `config/product-taxonomy.json`。后台模式在边缘缓存过期后读取新数据；静态模式则需重新部署。


### 首屏性能

页面内联底色并预加载 Hero 图片。导航、正文和按钮使用系统字体。Hero 标题按语言预加载品牌字体子集，并通过 `font-display: optional` 在慢速连接下沿用首帧的系统字形。标题变更时同步更新 `scripts/gen-hero-fonts.mjs` 中的字形输入并运行 `npm run gen:hero-fonts`。About 用 art direction 为手机提供生成 WebP，并由 `sizes` 按 cover 后的实际绘制宽度选择，桌面保留原图候选；图片保持懒加载。页脚与咨询区背景按窄屏视口和多档像素密度选用竖向/方形轻量图，宽屏回退原图，不新增预加载。调整这些图片的尺寸或裁切后运行 `npm run gen:home-images` 并提交生成物。

## 目录结构

```
api/          数据访问层（页面唯一 seam，页面不直接 $fetch）：featured / portalProducts
assets/css/   设计令牌（design-tokens/global/markdown，从 monorepo 移植）
components/   导航/页脚/归档页组件
composables/  公开资讯接口、站点语言与链接
config/       双语设备数据、链接与字体配置
pages/        路由页面
server/       Nitro 语言入口、代理中间件、缓存策略与 sitemap 路由
utils/        纯函数（fileUrl / markdown / siteUrl / cachePolicy），单测覆盖
public/_headers  Cloudflare 静态资源缓存规则（只作用于 Workers Static Assets）
scripts/      构建期字体子集生成脚本（Node）
```

## 领域词汇

官网门户 / 内容精选（featured content）/ 精选内容归档页 / 阅读量的定义见 FL 主仓库 `CONTEXT.md`「门户与内容」小节；本仓库 `docs/adr/` 记录独立仓库、首屏与 Cloudflare Workers 部署决策。门户 UI 上「内容精选」板块的标题为「资讯」。
