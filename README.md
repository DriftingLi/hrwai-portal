# 工程车之家官网（HRWAI Portal）

独立 **Astro 7 静态优先**官网，承载 `www.hrwai.cn`：三种语言（zh / en / ru）的首页、产品目录与详情、资讯归档与文章、案例与行业方案。构建期从公开 API 拉取完整数据快照，生成全部静态 HTML、查询用静态 JSON 索引与 sitemap；运行期只交付静态资产，部署在腾讯云 **EdgeOne Makers** 上，不部署 Node.js SSR 或 API Cloud Functions。

运行期唯一的计算是 `edge-functions/` 里的两个写接口 Edge Functions（询盘与文章阅读量计数）和根 `middleware.ts`（根路径语言协商、依赖 query 的旧产品分类兼容跳转）。浏览器不再请求任何公开读 API；产品搜索、归档筛选与分页读取构建期生成的静态索引。

内容发布由管理员在独立的 `portal-backstage` 管理后台手动触发 EdgeOne 部署 WebHook：后台批量保存/上架/下架只标记“官网待更新”，管理员点击“发布到官网/重建官网”时才消耗一次部署额度，不会自动重建。架构决策见 [ADR-0005](docs/adr/ADR-0005-astro-static-edgeone-manual-release.md)（取代 [ADR-0004](docs/adr/ADR-0004-cloudflare-workers.md)，并修订 ADR-0001 / ADR-0003）。

## 技术栈与边界

- **Astro 7**（`output: 'static'`，`build.format: 'directory'`）+ `@astrojs/vue`；没有 SSR adapter。
- **Vue 3 islands**：导航、轮播、统计、产品搜索/筛选/图库、询盘、资讯归档、文章目录/主题/灯箱、Word 正文、案例/方案筛选与图库；组件显式导入 Vue API，不使用 Nuxt 自动导入或整页客户端路由。
- **构建期快照**：`src/snapshot/` 负责拉取/校验/派生；生产构建从 `PORTAL_API_BASE` 的公开 API 拉取，失败即构建失败（不会发布空站）；CI 与本地 fixture 构建使用固定快照，不访问真实后端。
- **静态索引**：`dist/indexes/` 只交付运行期查询需要的 `products.json`、`featured-zh/en/ru.json`、`cases.json`（同一份快照生成，CDN 直接提供）；站点配置不写入公开 JSON，路由清单由构建校验使用 sitemap 而非公开索引。
- **运行期写接口**：仅 `POST /api/portal/inquiries` 与 `POST /api/featured-content/:id/view`，见 [docs/edgeone-runtime.md](docs/edgeone-runtime.md)。
- **测试**：Vitest（Node + happy-dom）覆盖纯业务规则、快照/路由/SEO、Vue islands 交互、Edge 代理处理器、中间件、`edgeone.json` 契约与仓库/产物边界。
- **Node.js**：`>=22.23.4`（Astro 7.5 要求；EdgeOne Makers 构建使用预装的 `24.5.0`，见 `edgeone.json`）。

已移除 Nuxt 4 / Nitro / Vue Router / `@nuxtjs/robots` / `@nuxtjs/sitemap` / `@nuxt/test-utils` / `ofetch` / Wrangler 与 Cloudflare Workers 配置及旧 Nuxt 源码；旧仓库内的兼容 re-export 不再保留。

## 目录结构

```
src/
  pages/            Astro 路由（三语首页/资讯/文章/产品/案例/方案/404/robots/sitemap/索引端点）
  layouts/          PortalLayout.astro（样式、SEO、外壳）
  components/       Astro 静态区块 + Vue islands（home/article/news/product/showcase/site/inquiry）
  snapshot/         构建期快照加载、校验、派生、路由枚举、静态索引
  catalog/         产品目录分类与设备数据（含 product-taxonomy.json）
  content/          精选内容、案例/方案静态数据与 Markdown/docx 目录
  i18n/             三语元数据、URL 与语言协商纯函数
  media/            媒体 URL 解析
  seo/              SEO 头、描述、站点 URL、sitemap 与静态 URL 清单
  site/             品牌、Hero 配置、hero 标题唯一来源 hero-titles.json
  styles/           样式入口（引用 assets/css）与首屏关键 CSS
  config/env.ts     构建期 PORTAL_* 环境契约
edge-functions/     两个写接口 Edge Functions（V8 Web API）+ 共享 _lib/portal-proxy.ts
middleware.ts       EdgeOne 根中间件（根路径语言协商 + 旧 query 筛选 301）
scripts/            astro-fixture.mjs / verify-astro-dist.mjs / gen-hero-fonts.mjs / font-weights.mjs
assets/css/         设计令牌、全局/目录/Markdown 样式与生成的 hero-fonts.css
config/             生成的 heroTitleFonts.ts（字体预载清单）与图片来源说明
public/             静态图片、字体子集、百度验证 HTML 等（不再包含 Cloudflare _headers）
docs/               EdgeOne 运行期/部署说明与 ADR
```

## 环境变量

所有构建期变量使用无框架前缀的 `PORTAL_*` 契约，完整占位与说明见 [.env.example](.env.example)。构建期变量会被固化进静态页面/索引/sitemap，修改后必须重新构建。旧 `NUXT_*` 变量不再被读取。

### 构建期（本地、CI、EdgeOne Makers 构建环境）

| 变量 | 必填 | 说明 |
| --- | --- | --- |
| `PORTAL_SITE_URL` | 是 | canonical / OG / hreflang / sitemap / robots 使用的站点基址（如 `https://www.hrwai.cn`）；裸域会自动补 `www.`。缺失时构建失败 |
| `PORTAL_SNAPSHOT_MODE` | 否 | `api`（默认，生产构建从公开 API 拉取并校验）或 `fixture`（仅本地/CI 固定快照，不访问真实后端） |
| `PORTAL_API_BASE` | api 模式必填 | 公开后端绝对 http(s) 基址；首尾空白忽略、尾斜杠归一化去除；Edge Functions 运行期也读取同名变量，但两者分别在构建/运行环境配置 |
| `PORTAL_MEDIA_BASE` | 否 | 后端 `/static`、`/uploads` 等媒体的公开 CDN/回源基址；缺省沿用 `PORTAL_API_BASE` |
| `PORTAL_TRAINING_URL` | 否 | 培训站入口，缺省 `https://training.gdyidao.cn` |
| `PORTAL_ICP` | 否 | 页脚 ICP 备案号；留空使用默认值，显式设为空字符串则不输出备案信息 |
| `PORTAL_BAIDU_VERIFICATION` | 否 | 百度站长平台验证码；留空不输出对应 meta |
| `PORTAL_SNAPSHOT_TIMEOUT_MS` | 否 | 构建期快照请求超时毫秒，默认 8000，必须为正整数 |

### 运行期（仅 EdgeOne Makers 控制台环境变量 / Secret）

| 变量 | 必填 | 说明 |
| --- | --- | --- |
| `PORTAL_API_BASE` | 是 | Edge Functions 回源后端基址（绝对 http(s) URL，可带路径前缀，不带凭据/查询串/片段）；首尾空白忽略，尾斜杠归一化去除 |
| `PORTAL_API_ORIGIN_TOKEN` | 是（Secret） | 回源鉴权 token；首尾空白忽略后必须非空且只含可见 ASCII（内部空白/控制字符非法）；Edge Functions 先删除客户端同名头，再仅注入部署环境中的 `X-Origin-Token`；留空或非法时写接口安全失败 503，不回源 |

不要提交真实 token，不要打印到日志或放入任何 `PUBLIC_` / 前端可见配置。最小权限：token 只应允许调用询盘与阅读量计数相关的回源接口。

### 管理后台手动发布（portal-backstage 部署环境）

不属于本仓库构建变量，配置在 `portal-backstage` 部署环境（示例见其 `deploy/example.env`）：

| 变量 | 默认 | 说明 |
| --- | --- | --- |
| `PORTAL_DEPLOY_WEBHOOK_URL` | 无（未配置则不能触发） | EdgeOne 项目部署 WebHook 地址；视为 bearer secret，只在服务端读取，不入库、不写日志、不返回前端 |
| `PORTAL_DEPLOY_COOLDOWN_SECONDS` | 600 | 重建冷却秒数；冷却期内重复请求只返回“构建已受理/处理中”，不再调用 WebHook |
| `PORTAL_DEPLOY_TIMEOUT_SECONDS` | 10 | 调用部署 WebHook 的超时秒数；只有 2xx 视为已受理 |

## 本地开发与验证

```bash
npm ci

# 以下二选一：
# 1) 不依赖真实后端：fixture 快照 + 默认站点地址
npm run dev:fixture          # Astro dev（fixture 模式）
# 2) 连接公开后端：复制 .env.example 为 .env 并填写 PORTAL_SITE_URL / PORTAL_API_BASE 等
#    （astro.config.mjs 会在 dev/build 加载项目根 .env；已导出的 shell 环境变量优先）
npm run dev                  # Astro dev

npm test                     # Vitest（单测 + Edge/中间件/配置/边界契约）
npm run typecheck            # Astro/Vue/TS 类型检查 + Edge Functions/中间件严格 TS 检查
npm run build:fixture        # 固定快照静态构建（含 gen:hero-fonts / gen:body-fonts 前置钩子），产出 dist/
node scripts/verify-astro-dist.mjs   # 产物边界 + 路由/关键静态文件校验
npm run preview              # 本地预览已构建的 dist/
```

生产快照构建（需要真实后端，或本地联调时）：

```bash
PORTAL_SITE_URL=https://www.hrwai.cn PORTAL_API_BASE=https://api.example.com npm run build
node scripts/verify-astro-dist.mjs
```

`npm run dev` / `npm run build` 会在启动时把项目根目录 `.env` 载入 `process.env`（Astro 自身不会把 `.env` 写入 `process.env`）；已有的 shell/CI 环境变量优先于 `.env`。`.env` 已被 `.gitignore` 忽略，不要提交真实 token。

### Hero 字体生成物

Hero 标题唯一来源是 `src/site/hero-titles.json`。修改标题或字体包后运行：

```bash
npm run gen:hero-fonts
```

会重写并入库：`public/fonts/hero/*`（子集 woff2）、`assets/css/hero-fonts.css`、`config/heroTitleFonts.ts`。`npm run build` 的 `prebuild` 与 `npm run build:fixture` 的 `prebuild:fixture` 钩子会自动重新生成；CI 检查这些路径无漂移。

中文正文 MiSans Regular/Demibold 由 `npm run gen:body-fonts` 从 `misans` 包生成到 `public/fonts/body/`（不入库，由 `prebuild` / `predev` 钩子生成）；`PortalLayout` 的模块脚本在 zh-CN 页面首屏后按需注入 `/fonts/body/misans.css`，不进入阻塞样式表，en/ru 页面不加载。

## 构建与部署（EdgeOne Makers 静态托管）

- `edgeone.json` 是唯一部署配置：`installCommand: npm ci`、`buildCommand: npm run build && node scripts/verify-astro-dist.mjs`、`outputDirectory: ./dist`、`nodeVersion: 24.5.0`。
- 构建产物只有静态文件与 `indexes/*.json`；没有 SSR adapter、没有 Node.js Cloud Functions、没有 Nitro/Cloudflare `_headers` 等遗留文件。`scripts/verify-astro-dist.mjs` 强制检查路由完整性、关键静态页面（`index.html`、`404.html`、`sitemap.xml`、`robots.txt`、三语首页、资讯/产品/案例/方案入口、百度验证文件）以及禁止的服务端/Nuxt/Cloudflare/Cloud Functions 产物。
- 静态重定向在 `edgeone.json` 的 `redirects`：隐藏资讯分类 `/news/exam`、`/news/notice` → `/news`（302）；确定性的旧产品分类 `mall-c152` 合并路径（含三语前缀）→ `.../attachments-accessories/mall-c151`（301）。依赖 query 的 `?category=mall-c152` 由根 `middleware.ts` 做 301。
- 根路径 `/` 由 `middleware.ts` 按 Cookie `portal_locale` → `Accept-Language` → 地区（Makers geo）302 到 `/zh` / `/en` / `/ru`，响应 `Cache-Control: private, no-store`、`Vary: Accept-Language, Cookie`；无中间件时由静态 `dist/index.html` 做浏览器端兜底跳转并给出三语可点击链接。
- 缓存策略：`/api/*` 一律 `no-store`（Edge Functions 自身也强制）；`/_astro/*` 内容哈希一年 immutable；`/fonts/hero/*`、`/fonts/body/*`、`/images/*` 一天 + 一周 SWR；HTML 页面（含 `/product/*` 与 `/zh/*`）、`/indexes/*`、`sitemap.xml`、`robots.txt` 为 `public, max-age=0, must-revalidate`，保证新部署后 HTML 与静态索引一起刷新。header 规则按路径集合互不重叠，构建守卫逐条校验每条静态路由与 HTML 文件恰好命中一条规则。完整规则与边界见 [docs/edgeone-runtime.md](docs/edgeone-runtime.md)。
- Edge Functions 只暴露两个写接口（`POST /api/portal/inquiries` 与 `POST /api/featured-content/:id/view`），不提供通用 `/api/**` 或 `/static/**` 代理；回源令牌只来自 Makers Secret。Edge Functions 使用独立的调用次数/CPU 时间额度，目标是让 Cloud Functions 调用次数与 GB-s 相对基线 **不增加（目标 0）**。

### 管理员手动发布流程（官网待更新）

1. 产品上架/下架/发布修改、删除已上架产品、精选内容发布/定时到点、案例上下架等**公开数据变化**，在 `portal-backstage` 同一事务中标记“官网待更新”；草稿保存、翻译确认、阅读量计数、询盘提交不标记。
2. 连续批量编辑不会触发构建，也不消耗 EdgeOne 部署次数；管理员在后台看到待发布状态、上次触发人/时间与最近错误。
3. 拥有官网发布（`release`）权限的管理员点击“发布到官网/重建官网”，二次确认提示“将触发一次 EdgeOne 部署”；请求 `POST /api/admin/portal/rebuild`（携带 `expected_data_version`，可选 `force`），成功后只表示“已提交构建”，不代表已经上线。
4. 后台在默认 10 分钟冷却期内重复点击只返回“构建已受理/处理中”，不会重复调用 WebHook；无待更新且非强制时不消耗部署；WebHook 非 2xx、超时或网络失败保留“官网待更新”并记录脱敏错误，可冷却后重试。
5. EdgeOne 收到 WebHook 后执行一次新的 Astro 构建，读取触发时后端数据库的最新公开状态；构建失败时不会替换当前成功部署，旧静态站继续服务，管理员在 EdgeOne 查看结果后可强制重试当前版本。
6. 内容发布与代码推送部署相互独立：代码变更走 Git 集成的常规部署，内容发布只由管理员手动重建触发。

> 注意：每次受理的重建会消耗一次 EdgeOne 免费部署额度（免费版 500 次），因此禁止恢复“保存即构建/发布后自动 WebHook/自动重试”。官网静态页在管理员手动重建前不会反映后台内容变化。

### 上线前 EdgeOne 预览验收清单（本地无法验证的平台事项）

本地 CI 只能验证 fixture 构建、单测、类型检查与产物静态边界；下面这些必须在未切 DNS 的 EdgeOne Makers 预览项目上实测并记录证据：

- [ ] **真实后端构建**：用真实 `PORTAL_SITE_URL` / `PORTAL_API_BASE` 触发一次构建，确认快照 schema 校验通过、页面枚举完整；人为让后端不可达或返回非法数据时构建失败，且旧部署仍可访问。
- [ ] **Cloud Functions 用量**：记录预览项目基线，在完整页面/交互巡检与模拟写请求后，Cloud Functions 调用次数与 GB-s **不增加（目标 0）**；确认没有 Node SSR / API Cloud Functions 入口。
- [ ] **Edge Functions**：两个写接口方法/路径白名单与 no-store；询盘同源/大小限制/429 与后端状态透传；阅读量正整数 id；客户端伪造 `X-Origin-Token` 被覆盖；未配置 Secret/后端时安全 503/502；确认只出现根/旧链接重定向、询盘、阅读量这几类 Edge Function 调用，执行次数与 CPU 时间在免费额度 30% 内。
- [ ] **根中间件与静态跳转**：`/` 的 Cookie → `Accept-Language` → 地区 302、`Vary` 与 `private, no-store`；旧分类 query 301、隐藏资讯分类 302、确定性旧产品分类 301；静态 `dist/index.html` 在无中间件时仍可跳转。
- [ ] **静态响应头与缓存**：HTML/索引/sitemap/robots 可重新验证，`/_astro/*` 与字体哈希资源 immutable，图片/hero 字体缓存符合预期；确认部署后 HTML 与 `indexes/*.json` 同时切换、下架内容不会因长缓存长期可见。
- [ ] **静态 404 与路由**：不存在的路径与已下架产品返回真正 404（平台默认 404 状态行为需实测）；三语全部静态路由、sitemap、robots、百度验证文件可访问。
- [ ] **真实浏览器验收**：桌面与移动端首页/目录/资讯/文章/案例/方案；搜索、筛选、分页、图库、灯箱、Word 正文、询盘弹窗与失败/429 提示、阅读量计数；键盘/焦点/无障碍；SEO 标签与结构化数据。
- [ ] **手动发布链路**：后台公开数据变化只置“官网待更新”；批量发布后管理员一次点击只触发一次 WebHook；冷却期重复点击不重复调用；无待更新/非强制不消耗部署；WebHook 失败保留待更新可重试；重建后页面/索引/sitemap 一致，下架产品 404；确认后台默认冷却 10 分钟与超时配置。
- [ ] **回滚路径**：迁移稳定前保留原有线上部署与 DNS 回滚路径；记录 Cloudflare / 旧 EdgeOne 部署的回滚负责人和步骤。此仓库只清理仓库内的旧配置，不删除任何线上回滚资源。

### 本地已知限制

本机没有 EdgeOne Makers 预览环境，因此无法在本地验证：Edge Functions 实际路由与 Secret 注入、中间件与 `edgeone.json` redirects/headers/caches 在边缘的生效顺序、静态 404 平台状态、真实 CDN 缓存与部署切换原子性、真实 GB-s / Edge Functions 用量。上述事项以上线前预览清单为准，不能用 fixture 构建结果替代。

## 领域词汇

官网门户 / 内容精选（featured content）/ 精选内容归档页 / 阅读量的定义见 FL 主仓库 `CONTEXT.md`「门户与内容」小节；本仓库 `docs/adr/` 记录独立仓库、首屏与 Astro 静态优先 + EdgeOne 手动发布的架构决策。门户 UI 上「内容精选」板块的标题为「资讯」。
