import sharp from 'sharp'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { aboutImage, aboutMobileImage, homeImageVariants } from '../homeImages'

const repoRoot = join(__dirname, '..', '..')
const publicFile = (url: string) => join(repoRoot, 'public', url.slice(1))
const componentStyle = (name: string) => readFileSync(join(repoRoot, 'components', name), 'utf8')
  .match(/<style[^>]*>([\s\S]*)<\/style>/)?.[1] ?? ''

describe('home image variants', () => {
  it('offers the About photo from its mobile content width through the original', () => {
    expect(aboutImage.src).toBe('/images/about.webp')
    expect(aboutImage.sizes).toBe(
      '(max-width: 480px) calc(117vw - 46px), (max-width: 600px) calc(100vw - 40px), (max-width: 900px) 93vw, 720px'
    )
    expect(aboutImage.srcset.split(', ')).toEqual([
      '/images/home/about-480.webp 480w',
      '/images/home/about-800.webp 800w',
      '/images/home/about-960.webp 960w',
      '/images/home/about-1120.webp 1120w',
      '/images/home/about-1440.webp 1440w',
      '/images/about.webp 1600w'
    ])
  })

  it('never offers the original About photo to the phone art direction', () => {
    expect(aboutMobileImage.sizes).toBe(aboutImage.sizes)
    expect(aboutMobileImage.srcset.split(', ')).toEqual([
      '/images/home/about-480.webp 480w',
      '/images/home/about-800.webp 800w',
      '/images/home/about-960.webp 960w',
      '/images/home/about-1120.webp 1120w',
      '/images/home/about-1440.webp 1440w'
    ])
    expect(aboutMobileImage.srcset).not.toContain('/images/about.webp')
  })

  it('ships every generated variant at the dimensions its source recipe declares', async () => {
    expect(homeImageVariants.map(({ url }) => url)).toEqual([
      '/images/home/about-480.webp',
      '/images/home/about-800.webp',
      '/images/home/about-960.webp',
      '/images/home/about-1120.webp',
      '/images/home/about-1440.webp',
      '/images/home/footer-bg-720.webp',
      '/images/home/footer-bg-960.webp',
      '/images/home/footer-bg-1352.webp',
      '/images/home/inquiry-bg-600.webp',
      '/images/home/inquiry-bg-960.webp',
      '/images/home/inquiry-bg-1120.webp'
    ])

    for (const variant of homeImageVariants) {
      expect(existsSync(publicFile(variant.url)), `缺少 ${variant.url}`).toBe(true)
      const metadata = await sharp(publicFile(variant.url)).metadata()
      expect(metadata.format, variant.url).toBe('webp')
      expect([metadata.width, metadata.height], variant.url).toEqual([variant.width, variant.height])
    }
  })

  it('loads narrow backgrounds on phones and leaves desktop photos to wider viewports', () => {
    const footer = componentStyle('PortalFooter.vue')
    const inquiry = componentStyle('PortalInquiryForm.vue')
    const footerRetina125 = String.raw`@media \(min-resolution: 1\.25dppx\), \(-webkit-min-device-pixel-ratio: 1\.25\)`
    const footerRetina175 = String.raw`@media \(min-resolution: 1\.75dppx\), \(-webkit-min-device-pixel-ratio: 1\.75\)`
    const inquiryRetina15 = String.raw`@media \(min-resolution: 1\.5dppx\), \(-webkit-min-device-pixel-ratio: 1\.5\)`
    const inquiryRetina2 = String.raw`@media \(min-resolution: 2dppx\), \(-webkit-min-device-pixel-ratio: 2\)`

    expect(footer).toContain("--footer-photo: url('/images/home/footer-bg-720.webp');")
    expect(footer).toMatch(new RegExp(String.raw`${footerRetina125} \{\s*\.portal-footer \{ --footer-photo: url\('/images/home/footer-bg-960\.webp'\); \}\s*\}`))
    expect(footer).toMatch(new RegExp(String.raw`${footerRetina175} \{\s*\.portal-footer \{ --footer-photo: url\('/images/home/footer-bg-1352\.webp'\); \}\s*\}`))
    expect(footer).toMatch(/@media \(min-width: 601px\) \{\s*\.portal-footer \{ --footer-photo: url\('\/images\/hero-b-1672\.webp'\); \}\s*\}/)
    expect(footer.indexOf('@media (min-resolution: 1.25dppx)')).toBeLessThan(footer.indexOf('@media (min-resolution: 1.75dppx)'))
    expect(footer.indexOf('@media (min-resolution: 1.75dppx)')).toBeLessThan(footer.indexOf('@media (min-width: 601px)'))

    expect(inquiry).toContain("--inquiry-photo: url('/images/home/inquiry-bg-600.webp');")
    expect(inquiry).toMatch(new RegExp(String.raw`${inquiryRetina15} \{\s*\.portal-inquiry--inline::before \{ --inquiry-photo: url\('/images/home/inquiry-bg-960\.webp'\); \}\s*\}`))
    expect(inquiry).toMatch(new RegExp(String.raw`${inquiryRetina2} \{\s*\.portal-inquiry--inline::before \{ --inquiry-photo: url\('/images/home/inquiry-bg-1120\.webp'\); \}\s*\}`))
    expect(inquiry).toMatch(/@media \(min-width: 521px\) \{\s*\.portal-inquiry--inline::before \{ --inquiry-photo: url\('\/images\/hero-a-1280\.webp'\); \}\s*\}/)
    expect(inquiry.indexOf('@media (min-resolution: 1.5dppx)')).toBeLessThan(inquiry.indexOf('@media (min-resolution: 2dppx)'))
    expect(inquiry.indexOf('@media (min-resolution: 2dppx)')).toBeLessThan(inquiry.indexOf('@media (min-width: 521px)'))

    expect(footer).not.toMatch(/preload|fetchpriority|rel=.preload/)
    expect(inquiry).not.toMatch(/preload|fetchpriority|rel=.preload/)
  })
})
