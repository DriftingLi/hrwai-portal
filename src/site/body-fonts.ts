// 中文正文 MiSans（Regular/Demibold）按需加载：只在 zh-CN 页面、首屏之后注入 /fonts/body/misans.css。
// 生成物由 scripts/gen-body-fonts.mjs 产出；不进入阻塞样式表；hero 的 Heavy 子集仍由 hero-fonts.css 提供。
export const ZH_BODY_FONT_HREF = '/fonts/body/misans.css'

export function shouldLoadZhBodyFonts(language: string | null | undefined): boolean {
  return /^zh(?:-|$)/i.test((language ?? '').trim())
}

export function loadZhBodyFonts(language: string | null | undefined = typeof document === 'undefined' ? undefined : document.documentElement.lang): Promise<void> {
  if (!shouldLoadZhBodyFonts(language) || typeof document === 'undefined') return Promise.resolve()
  if (document.querySelector('link[data-zh-body-fonts]')) return Promise.resolve()
  return new Promise<void>(resolve => {
    const link = document.createElement('link')
    link.rel = 'stylesheet'
    link.href = ZH_BODY_FONT_HREF
    link.setAttribute('data-zh-body-fonts', '')
    link.addEventListener('load', () => resolve(), { once: true })
    link.addEventListener('error', () => resolve(), { once: true })
    document.head.appendChild(link)
  })
}

export function scheduleZhBodyFonts(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return
  const start = () => {
    const run = () => { void loadZhBodyFonts() }
    const idle = (window as unknown as { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number }).requestIdleCallback
    if (typeof idle === 'function') idle(run, { timeout: 2000 })
    else window.setTimeout(run, 0)
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true })
  else start()
}
