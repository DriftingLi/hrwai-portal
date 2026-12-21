/** 读取 Nitro 在 Cloudflare Workers 上注入的 request.cf.country；其他运行时返回 undefined。 */
export function cloudflareCountry(context: unknown): string | undefined {
  if (!context || typeof context !== 'object') return undefined
  const cf = (context as { cf?: unknown }).cf
  if (!cf || typeof cf !== 'object') return undefined
  const country = (cf as { country?: unknown }).country
  return typeof country === 'string' && country ? country : undefined
}
