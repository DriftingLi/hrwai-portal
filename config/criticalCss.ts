// Keep the initial page surface aligned with the main palette before external CSS arrives.
export const criticalCss =
  ':root{--color-bg-page:#ffffff}' +
  'html,body{margin:0;background:var(--color-bg-page)}'
