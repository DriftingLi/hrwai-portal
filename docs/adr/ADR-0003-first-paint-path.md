# ADR-0003：首屏渲染路径（关键 CSS 内联 + 字体异步）

- 状态：历史记录（部分被取代，见下方「当前状态」）
- 日期：2026-10-23
- 关联：首屏白屏诊断（首页加载短暂白屏）

## 当前状态（2026-12-23 核对）

> 以下正文保留 2026-10-23 的白屏诊断与决策记录供追溯，**不是现行操作指南**；当前字体与缓存实现按本节区分。

- **字体方案已被取代：系统字体 + Hero 标题品牌字体子集。** 旧的全量站点字体异步方案已移除：`scripts/gen-site-fonts.mjs`、`config/siteFonts.ts` 与 `public/fonts/site/`（含 `public/fonts/site.<hash>.css`）都不在仓库中，旧的生成命令也已不存在，不要按旧方案运行或找这些文件。现行实现由 `scripts/gen-hero-fonts.mjs`（`npm run gen:hero-fonts`，`prebuild` 自动触发）从 `config/hero-titles.json` 生成 Hero 字形，维护 `assets/css/hero-fonts.css`、`config/heroTitleFonts.ts` 与 `public/fonts/hero/*.woff2`。
- **缓存分层已由后续 ADR-0004 接管。** 本文第 6 条所述 EdgeOne Pages 缓存分层（`edgeone.json`、`/fonts/site/*`、HTML SWR 等）是 2026-10-23 的历史方案，**不再是当前生产路由**。本仓库的 `edgeone.json` 与根 `middleware.ts` 只是迁移前遗留 / 切流回退配置，Cloudflare 构建不读取，不能作为当前生产缓存依据。

## Context

首页在真实网络下首屏白屏 3s 量级，诊断把原因收敛到一条链：

1. 字体 `@font-face` 原本走 `nuxt.config.ts` 的 `css` 数组，被 Vite 打进**入口样式表** `entry.*.css`。MiSans 四个字重各 100 个 `unicode-range` 切片，加三个 @fontsource 包，共 451 条 `@font-face`，把这份样式表撑到 **527KB**（gzip 前）。
2. 入口样式表是**渲染阻塞**资源：它没下载+解析完，浏览器不画第一帧，停在 UA 默认白底。截断网络下这一等就是数秒——这是白屏的主体。
3. `.hero-in` 的入场动画从 `opacity: 0` 起步，即使样式表到了，hero 文案还要再淡入一次，等于在等待之外再叠一段空窗（实测 `.hero-title` 在 224ms 时为 0、884ms 时 0.34、1255ms 才到 1）。
4. `html`/`body` 没有兜底底色（`rgba(0,0,0,0)`），所以「样式表未到时」画出来的就是纯白。

已量到的对照：拦截 CSS 请求后 FCP 3008ms→960ms；节流 A/B 下 527KB 样式表 7848ms vs 25KB 样式表 1340ms。

## Decision

> **历史记录（2026-10-23）。** 第 1–3、7 条中的旧站点字体生成链已被现行 Hero 子集方案取代，第 6 条 EdgeOne 缓存已由本仓库的 ADR-0004 接管；以下保留当时的决策与数据，用于理解决策来路。

1. **（历史方案，已失效）把字体声明移出阻塞路径**。当时由 `scripts/gen-site-fonts.mjs` 解析 `@fontsource/*` 与 `misans` 的 `@font-face`，只保留 woff2 源，字体文件复制到 `public/fonts/site/` 并按内容哈希命名，汇总成 `public/fonts/site.<hash>.css`（内容哈希 → 可 `immutable`）。入口样式表当时降到 **29KB**（gzip 6.4KB）。该脚本、`config/siteFonts.ts` 与 `public/fonts/site/` 均已移除，现行方案见「当前状态」。
2. **（旧字体方案的配套机制）字体样式表异步加载**：当时 SSR 只发 `preload as=style`（并行下载、预热缓存，本身不阻塞），水合完成后由 `onMounted` 插入 `<link rel="stylesheet">`，`<noscript>` 兜底，全程不进渲染阻塞路径。该机制随旧字体生成链一起成为历史，现行字体实现见「当前状态」。
   *为什么不用更常见的 `media="print"` + `onload` 切 `all`*：unhead 在水合时会把 SSR 的 props 重新打到 DOM 上，`media` 被改回 `print`，字体样式表永远不生效。实测（去掉 HTML 里的 `<script>` 后 `media` 能正确变成 `all`、注册 475 个字体面；带脚本时停在 `print`、只有 24 个 hero 面）确认了这一点。改成水合后插入 DOM 就绕开了 unhead 对 head 标签的接管。
3. **（当时的 Hero 子集规模；子集留阻塞样式表的机制延续至今）hero 首屏字体子集仍留在阻塞样式表里**（当时 `assets/css/hero-fonts.css`，24 条 / 4.9KB）。它覆盖首屏文案的全部码点；去掉它 hero 标题会先用系统字体渲染再跳 MiSans（swap 二次闪变），代价比这 4.9KB 大。当前 `assets/css/hero-fonts.css` 由 `scripts/gen-hero-fonts.mjs` 维护，不再是当时的 24 条 / 4.9KB，现行方案见「当前状态」。
4. **首屏关键 CSS 内联进 `<head>`**（`config/criticalCss.ts`，< 0.5KB）：`:root` 两个颜色变量 + `html,body` 底色 + `.hero` 底色与满屏高度。HTML 一到就出正确首帧，不必等任何外部样式表。`tagPriority: 'critical'` 保证排在 Nuxt 注入的样式之前。选择器刻意用 `.hero` 而不是 `#hero`：这段样式先解析，但必须让入口样式表里的 `.hero[data-v-xxx]` 能覆盖它（尤其 `100vh`/`100dvh` 双写），ID 选择器会把覆盖顶回去——测试锁住了这条。
5. **hero 入场动画只做位移、不做透明度**：`@keyframes heroIn` 去掉 `opacity`，delay 从 0.12/0.24/0.36/0.9s 收紧到 0.06/0.12/0.18/0.28s。首帧就有文案。
6. **（历史方案，已失效；不是当前生产路由）缓存分层**（当时的 `edgeone.json`）：`/_nuxt/*` 与 `/fonts/site/*` 内容哈希 → `max-age=31536000, immutable`；`/_nuxt/builds/*` 必须 `max-age=0`（否则整站指到旧 chunk）；`/fonts/hero/*`、`/images/*` 一天缓存 + 一周 SWR；HTML 交给 SWR 路由规则（`s-maxage=60`），不在 `edgeone.json` 覆盖。这些 EdgeOne 规则已由 ADR-0004 的 Cloudflare Workers / Workers Cache 方案取代，不要按本条配置或解释当前生产缓存。
7. **一致性的闸**：`config/__tests__/criticalCss.spec.ts` 校验内联变量与 `design-tokens.css` 取值一致、规则形状、体积上限（现仍保留）；当时由 `prebuild`/`predev` 自动重建旧字体样式表。现行字体生成由 `prebuild` 钩子执行 `npm run gen:hero-fonts`，见「当前状态」。

## Consequences

- 首屏 FCP（4G 节流 + 4× CPU 节流，同机 A/B 代理）：**7632ms → 3376ms**（第二轮 7392 → 2740）。当时同一口径下线上为 9928ms。
- 首帧底色（拦截全部样式表 1.2s 时采样）：改前 `html/body/.hero` 全是 `rgba(0,0,0,0)`（即白屏）；改后 `rgb(11,17,32)`。
- hero 文案（`.hero-title`）在首帧即 `opacity: 1`，不再有淡入空窗。
- **（当时的字体结论）** 字体从「渲染阻塞」变成「异步到达」：正文区在字体就绪前用系统字体，视觉上无感；首屏 hero 不受影响（子集仍阻塞）。若后续要彻底消除正文的字体切换，可再考虑 `size-adjust` 调优的 fallback 字体，本 ADR 不做。
- **（历史生成物，均已移除）** `public/fonts/site/`（当时 427 个 woff2，8MB）与 `public/fonts/site*.css` 曾是生成物，**不入库**（`.gitignore`）；`config/siteFonts.ts` 当时虽是生成物但要入库，因为 `typecheck` / 单测不走 `prebuild`，缺它 `app.vue` 的 import 会解析失败。这些路径现已不在仓库，现行字体生成物见「当前状态」。
- 当时字体包升级后必须重跑旧生成命令（`prebuild`/`predev` 已覆盖常规路径）。该命令与旧生成链均已被移除；现行用 `npm run gen:hero-fonts`（`prebuild` 已挂接），不要运行旧脚本。
- 内联关键 CSS 是 `design-tokens.css` 的副本，两处要同步；那条测试就是闸，但它是「改错会红」而非「自动同步」。
- **（历史缓存遗留说明，已由 ADR-0004 取代）** 遗留：`/_nuxt/builds/*` 之外，EdgeOne 默认对 HTML 也下发 `max-age=0`，靠 `routeRules` 的 SWR 头覆盖；若当时关掉 SWR，需要重新确认 HTML 的缓存语义。这是当时的 EdgeOne 约束，不再是当前生产路由。
