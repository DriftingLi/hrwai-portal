type ImageVariant = {
  url: string
  width: number
  height: number
}

export const homeImageVariants: ImageVariant[] = [
  { url: '/images/home/about-480.webp', width: 480, height: 320 },
  { url: '/images/home/about-800.webp', width: 800, height: 533 },
  { url: '/images/home/about-960.webp', width: 960, height: 640 },
  { url: '/images/home/about-1120.webp', width: 1120, height: 746 },
  { url: '/images/home/about-1440.webp', width: 1440, height: 960 },
  { url: '/images/home/footer-bg-720.webp', width: 720, height: 1162 },
  { url: '/images/home/footer-bg-960.webp', width: 960, height: 1550 },
  { url: '/images/home/footer-bg-1352.webp', width: 1352, height: 2183 },
  { url: '/images/home/inquiry-bg-600.webp', width: 600, height: 600 },
  { url: '/images/home/inquiry-bg-960.webp', width: 960, height: 960 },
  { url: '/images/home/inquiry-bg-1120.webp', width: 1120, height: 1120 }
]

const toSrcset = (variants: ImageVariant[]) => variants
  .map(({ url, width }) => `${url} ${width}w`)
  .join(', ')

const aboutVariants = homeImageVariants.filter(({ url }) => url.startsWith('/images/home/about-'))
const aboutSizes = '(max-width: 480px) calc(117vw - 46px), (max-width: 600px) calc(100vw - 40px), (max-width: 900px) 93vw, 720px'

// On phones the cover photo paints wider than its box. Limit that art-directed
// source to generated variants so a high-DPR request never falls back to the
// full-size original. Wider viewports use the img srcset, which includes it.
export const aboutMobileImage = {
  srcset: toSrcset(aboutVariants),
  sizes: aboutSizes
}

export const aboutImage = {
  src: '/images/about.webp',
  srcset: toSrcset([...aboutVariants, { url: '/images/about.webp', width: 1600, height: 1066 }]),
  sizes: aboutSizes
}
