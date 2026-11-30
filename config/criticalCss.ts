// Keep the initial page surface aligned with the main palette before external CSS arrives.
export const criticalCss =
  ':root{--color-bg-page:#faf8f4}' +
  'html,body{margin:0;background:var(--color-bg-page)}'
