# 工程车之家官网（HRWAI Portal）

独立 Nuxt 4 应用，提供中、英、俄文首页、设备图册、内容精选归档及文章详情。门户从 `../FL` 对应服务读取公开资讯，通过 `language` 参数选择语言。

## 技术栈

Nuxt 4 + TypeScript + Nitro（standalone）+ Vitest + marked（服务端 Markdown 渲染）

## 环境变量

| 变量 | 必填 | 说明 |
| --- | --- | --- |
| `NUXT_API_INTERNAL_BASE` | 是 | SSR 直连后端内部地址（docker 网络 `http://backend:8080`，本地 `http://127.0.0.1:8080`）；浏览器请求经同源 `/api` 代理转发同一后端 |
| `PORTAL_SITE_URL` | 部署时建议 | canonical / OG / sitemap 使用的 www 站点地址（如 `https://www.example.com`）；未配置则输出相对路径 |
| `NUXT_PUBLIC_BAIDU_VERIFICATION` | 可选 | 百度站长平台验证码；留空不输出验证 meta |

## 本地开发

```bash
npm install
# 启动后端（monorepo backend，端口 8080）后：
npm run dev          # http://localhost:3000
npm test             # Vitest（数据访问层 seam）
npm run typecheck    # vue-tsc
```

## 构建与部署

```bash
# 构建 SSR 门户（资讯与 sitemap 运行时读取后端）
NUXT_API_INTERNAL_BASE=http://backend:8080 \
PORTAL_SITE_URL=https://www.example.com \
npm run build

# 产物：.output/（Nitro standalone）
node .output/server/index.mjs
```

- `edgeone.json`：EdgeOne Pages 构建配置（构建命令 / 安装命令 / Node 版本 / 缓存头），见下节
- `npm run gen:hero-fonts`：生成首页标题的字体子集和各语言的预加载清单。

### 部署（腾讯云 EdgeOne Pages）

生产与预览由 EdgeOne Pages 托管：仓库已通过 **Git 集成**连接，push 到 main 会自动构建并部署
（也可在控制台手动触发重新部署）。

| 项目 | 值 |
| --- | --- |
| 框架预设 | Nuxt（平台自动识别） |
| 构建命令 | `npm run build` |
| 安装命令 | `npm ci` |
| Node 版本 | 22.17.1（**必须 ≥ 22.12.0**：rolldown 的平台二进制要求 `^20.19.0 \|\| >=22.12.0`，低于该版本会被跳过安装，构建报 `Cannot find native binding`） |
| 输出目录 | 留空交由平台 Nuxt 预设处理 |

需要在「项目设置 - 环境变量」中配置：

| 变量 | 必填 | 说明 |
| --- | --- | --- |
| `NUXT_API_INTERNAL_BASE` | 是 | 填 EdgeOne 可访问的 FL 回源地址，并确认该地址提供官网使用的 `/api/portal/` 接口。部署后通过 `https://www.hrwai.cn/api/portal/product-counts` 验证代理。同一主机上的 `http://127.0.0.1:8080` 适用于本地开发 |
| `PORTAL_SITE_URL` | 是 | 门户自身的站点地址（canonical / OG / sitemap 使用）。当前为 `https://www.hrwai.cn`。非 www 地址会被自动补 `www.` 前缀（见 `utils/siteUrl.ts`），因此裸域填 `https://hrwai.cn` 也会归一化为 `https://www.hrwai.cn` |
| `PORTAL_TRAINING_URL` | 否 | 训练站入口，缺省 `https://training.gdyidao.cn` |
| `PORTAL_ICP` | 否 | 页脚 ICP 备案号，缺省为 `粤ICP备2026161235号-1`（hrwai.cn 的备案号）；留空则不输出备案信息 |
| `NUXT_PUBLIC_BAIDU_VERIFICATION` | 否 | 百度站长验证码，留空不输出验证 meta |
| `NUXT_PUBLIC_PRODUCT_CATALOG` | 否 | 设置为 `true` 后，从 FL 读取已发布产品。缺省使用随站点部署的原有产品清单 |

启用产品后台时，先部署包含 `000094_portal_products` 迁移和 `/api/portal/products` 的 FL 后端，确认接口返回原有 57 款产品，再设置 `NUXT_PUBLIC_PRODUCT_CATALOG=true` 并重新部署门户。通过 FL 的「角色权限」给运营账号分配「官网产品管理」，再在「官网产品」验证一次上架与下架。启用后，分类页每次请求读取已发布记录，首页数量最多按现有 60 秒 SWR 更新。

产品分类在 FL 的 `backend/internal/portalproduct/taxonomy/` 维护。调整后递增同级 `taxonomy.json` 清单的版本，按清单中的顺序合并分类数组，将版本和合并后的 `categories` 写入本仓库的 `config/product-taxonomy.json`。先部署 FL，确认 `/api/portal/products?category=construction&scope=subtree` 返回子分类产品，再部署 EdgeOne 门户。静态模式也使用这份分类快照。

> **域名分工**：门户（官网）用 `www.hrwai.cn`；后端接口与静态资源仍由 `gccsmile.com` 提供
> （后端返回的图片等绝对 URL 指向该域名，因此它对访客必须可达）。
>
> ✅ `hrwai.cn` 已完成 ICP 备案（**粤ICP备2026161235号-1**）。页脚备案号取自 `PORTAL_ICP`，
> 代码内缺省值已设为该号码；若 EdgeOne 项目环境变量里仍配着旧域名（gccsmile.com）的备案号，
> 需同步修改或删除该变量。

> **迁移历史**：此前经 GitHub Actions 构建镜像 + SSH 部署到自托管 PVE（production=pve-02 / testing=pve-01）的方式已停用，
> workflow、临时替换用的静态站（`yidao-static-site/`）以及全部服务器部署脚本（`deploy/`）均已删除。
> 原 GitHub Secrets / Variables 与分支保护中的 `check` 状态检查、testing 部署要求同步取消。

#### 缓存策略（`edgeone.json`）

EdgeOne Pages 默认给所有静态资源下发 `Cache-Control: public, max-age=0, must-revalidate`——
哪怕文件名带内容哈希也照样每次回源校验，等于把长缓存白白浪费。`edgeone.json` 按路径改写下发头：

| 路径 | 下发头 | 依据 |
| --- | --- | --- |
| `/_nuxt/*` | `public, max-age=31536000, immutable` | 文件名含内容哈希，内容变则 URL 变 |
| `/_nuxt/builds/*` | `public, max-age=0, must-revalidate` | Nuxt 的构建版本清单，**必须**实时（否则整站会指到旧 chunk） |
| `/fonts/hero/*` `/images/*` | `public, max-age=86400, stale-while-revalidate=604800` | URL 固定、内容会被替换，用一天缓存 + 一周 SWR 兜住更新 |
| `/` | `private, no-store` | 首次语言跳转依赖访客的 Cookie、浏览器语言和 IP 地区 |
| 语言首页、归档和详情 | 交给 Nuxt SWR 路由规则 | 各语言路径独立缓存 |

规则顺序敏感：`/_nuxt/builds/*` 必须排在 `/_nuxt/*` 之前（先匹配先生效）。`caches` 段同步声明
边缘缓存时长，避免只改下发头、边缘仍按默认 TTL 回源。

控制台无需再做任何缓存配置——上述规则随 `edgeone.json` 一起部署。**唯一的控制台步骤**是确认
「项目设置 → 环境变量」中的 5 个变量（见上表），改完需重新部署一次才生效。

> 排障：若线上某个 `/_nuxt/*` 资源仍返回 `max-age=0`，多半是命中了**部署前**的边缘缓存。
> 在控制台「缓存刷新」里按 URL 刷一次即可；新部署的产物 URL 本身就变了，正常访问不受影响。

### 首屏性能

页面内联底色并预加载 Hero 图片。导航、正文和按钮使用系统字体。Hero 标题按语言预加载品牌字体子集，并通过 `font-display: optional` 在慢速连接下沿用首帧的系统字形。标题变更时同步更新 `scripts/gen-hero-fonts.mjs` 中的字形输入并运行 `npm run gen:hero-fonts`。

## 页面与路由

| 路由 | 策略 | 说明 |
| --- | --- | --- |
| `/` | 302，禁用共享缓存 | 按访客语言跳到 `/zh`、`/en` 或 `/ru` |
| `/zh`、`/en`、`/ru` | SSR + SWR 60s | Hero、设备图册、内容精选和页尾 |
| `/products/[category]`、`/en/products/[category]`、`/ru/products/[category]` | SSR + SWR 600s | 分类图册、型号与咨询联系方式 |
| `/content/[id]`、`/en/content/[id]`、`/ru/content/[id]` | SSR + SWR 600s | Markdown 或 Word 详情，按文章语言选定路径。阅读量在浏览器水合后计数 |
| `/news`、`/news/[category]`、`/en/news`、`/ru/news` | SSR + SWR 60s | 内容精选归档、排序和分页 |
| `/sitemap.xml` | 运行时缓存 60s | 收录三种语言的首页、设备类别、资讯归档及已发布文章 |
| `/robots.txt` | 预渲染 | 搜索引擎规则及 sitemap 入口 |

EdgeOne Pages 根目录中间件读取 `geo.countryCodeAlpha2`。只有入口请求需要判断语言，显式站点路径按 URL 渲染。本地 Nitro 使用相同的 Cookie 与浏览器语言规则。

## 目录结构

```
api/          数据访问层（页面唯一 seam，页面不直接 $fetch）：featured
assets/css/   设计令牌（design-tokens/global/markdown，自 monorepo 移植）
components/   导航/页脚/归档页组件
composables/  公开资讯接口、站点语言与链接
config/       双语设备数据、链接与字体配置
pages/        路由页面
server/       Nitro 语言入口、API 和静态资源代理、sitemap
utils/        纯函数（fileUrl / markdown / siteUrl），单测覆盖
```

## 领域词汇

官网门户 / 精选内容 / 精选内容归档页 / 阅读量的定义见主仓库 `CONTEXT.md`「门户与内容」小节；本仓库 `docs/adr/` 记录独立仓库决策。
