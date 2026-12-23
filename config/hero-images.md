# 首页图片

新增照片按 [Unsplash License](https://unsplash.com/license) 使用，裁切后输出为三档 WebP，仅作作业场景展示。两张矿山照片沿用原有素材。

- [仓库叉车](https://unsplash.com/photos/a-large-warehouse-filled-with-lots-of-machines-p0VP_TOAd5E) · hero-warehouse
- [道路施工](https://unsplash.com/photos/red-road-rollers-and-paver-working-on-new-asphalt-road-jO5PYBWuVIA) · Wolfgang Weiser · hero-roads
- [堆场装卸](https://unsplash.com/photos/forklift-moving-shipping-containers-at-a-port-EoS4ZFRJCJ4) · hero-loading

## 首页轻量变体

以下派生图直接入库，页面只在对应视口/像素密度请求所需的一张；不改原件，不在构建或请求时生成。修改原图或配方后运行 `npm run gen:home-images`（`scripts/gen-home-images.mjs`，sharp 裁切/缩放，WebP 质量 80、effort 6、Lanczos3），提交新产物并复核下方断点。

| 用途 | 源文件 | 入库变体（`public/images/home/`） | 选择规则 |
| --- | --- | --- | --- |
| About 园区图 | `images/about.webp`（1600×1066） | `about-480.webp` 480×320、`about-800.webp` 800×533、`about-960.webp` 960×640、`about-1120.webp` 1120×746、`about-1440.webp` 1440×960 | `SectionAbout` 用 `<picture>`：≤900px 的 `<source>` 只提供 480/800/960/1120/1440 五档生成图，移动端即使 DPR 3 也不会回退原图；更宽视口由 `<img>` 的 `srcset` 在五档之外保留原图 1600 候选。`object-fit: cover` 让实际绘制照片比版心宽，`sizes` 因此按绘制宽度估算：≤480px 约 `calc(117vw - 46px)`（1.28 比例框 × 照片 1.5009 比例），481–600px 为 `100vw - 40px`，601–900px 为 `93vw`，更宽取定值 `720px`（实际约 696–725px）。仍为 `loading="lazy"`，保留原图占位属性。 |
| 页脚背景 | `images/hero-b-1672.webp`（1672×941） | `footer-bg-720.webp` 720×1162、`footer-bg-960.webp` 960×1550、`footer-bg-1352.webp` 1352×2183 | 从源图取居中 cover 的竖裁切（满高、约 583px 宽的可见窗口）再缩放，竖屏构图不变。≤600px 默认 720；DPR ≥1.25 时选 960、DPR ≥1.75 时选 1352；≥601px 回退原图宽幅。窄屏 cover 满高绘制宽约 677 CSS px，因此三档在 1×/约 1.25–1.5×/约 2× 屏幕上分别提供约 1.06/1.42/2.0 倍源像素，DPR 2 不再把 960 档放大到 2×。 |
| 咨询区右侧背景 | `images/hero-a-1280.webp`（1280×720） | `inquiry-bg-600.webp` 600×600、`inquiry-bg-960.webp` 960×960、`inquiry-bg-1120.webp` 1120×1120 | 取原图居中 720×720 可见窗口再缩放，方图对 ≤520px 的竖向背景盒保持 cover 构图并左右裁切。≤520px 默认 600；DPR ≥1.5 时选 960、DPR ≥2 时选 1120；≥521px 回退原图宽幅。绘制盒约 563×563 CSS px，默认档已提供约 1.07×清晰度，960/1120 档分别约 1.71×/1.99×，避免默认档低于 1×或 DPR 2 只拿到 960 档。 |

页脚与咨询区按 `min-resolution`（同时带 `-webkit-min-device-pixel-ratio` 前缀）逐档抬升照片清晰度，只改照片候选，随后 `min-width` 规则覆盖回桌面原图，所以宽屏高 DPR 不会拉取移动图；两者均保留原有渐变、蒙层、`center / cover` 与文案，不新增 preload。About 的 `sizes` 描述的是 cover 后绘制宽度，不是版心盒宽；若版心、`aspect-ratio`、`object-position` 或背景 `inset` 改变，须同步调整 `config/homeImages.ts`、相应媒体规则和本表。
