// 首屏 hero 标题字体的构建期挂载点（字体子集文件由 scripts/gen-hero-fonts.mjs 生成）。
import { heroTitleFontUrls } from '../../config/heroTitleFonts'
import type { PortalLocale } from '../i18n/locale'

/** 需要预加载的 hero 标题字体；ru 标题使用系统字形，不预加载。 */
export function heroFontPreloads(locale: PortalLocale): string[] {
  if (locale === 'ru') return []
  return [...heroTitleFontUrls[locale]]
}
