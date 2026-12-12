// Hero 首屏图与轮播帧配置。
// 图片由 .scratch/ 下的用户原图经 ImageMagick 一次性转 WebP 产出（800/1280/1672 三档）。
// hero-a = 深色图（avgLum 83，作首帧主背景）；hero-b = 亮图（avgLum 122，作第二帧）。
export const portalHeroImage = '/images/equipment-hero-1280.webp'
export const portalHeroSrcset = [
  '/images/equipment-hero-480.webp 480w',
  '/images/equipment-hero-800.webp 800w',
  portalHeroImage + ' 1280w'
].join(', ')
export const portalHeroSizes = '(max-width: 760px) calc(100vw - 32px), (max-width: 1400px) 56vw, 740px'

/** 首页 Hero 轮播帧（首帧为深色图，无 JS 时亦作静态背景）。 */
export const portalHeroSlides = [
  {
    key: 'a',
    src: '/images/hero-a-1672.webp',
    srcset: [
      '/images/hero-a-800.webp 800w',
      '/images/hero-a-1280.webp 1280w',
      '/images/hero-a-1672.webp 1672w'
    ].join(', '),
    sizes: '100vw'
  },
  {
    key: 'b',
    src: '/images/hero-b-1672.webp',
    srcset: [
      '/images/hero-b-800.webp 800w',
      '/images/hero-b-1280.webp 1280w',
      '/images/hero-b-1672.webp 1672w'
    ].join(', '),
    sizes: '100vw'
  }
] as const

export type PortalHeroSlide = typeof portalHeroSlides[number]

/** 首帧预载清单（仅第一帧进 preload，避免首屏并发下载三张图）。 */
export const portalHeroPreload = portalHeroSlides[0]
