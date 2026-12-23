export const DEFAULT_PROXY_TIMEOUT_MS = 8000
// Node/Workers 定时器的 32 位有符号上限；超过会被当成 1ms 立即触发。
const MAX_PROXY_TIMEOUT_MS = 2_147_483_647

/** 规范化部署环境变量（运行时可能是字符串）与 runtimeConfig 数值，不可用就回落默认 8 秒。 */
export function resolveProxyTimeoutMs(value: unknown): number {
  const parsed = typeof value === 'number'
    ? value
    : typeof value === 'string' && value.trim() !== '' ? Number(value.trim()) : Number.NaN
  if (!Number.isFinite(parsed) || parsed <= 0) return DEFAULT_PROXY_TIMEOUT_MS
  return Math.max(1, Math.min(Math.floor(parsed), MAX_PROXY_TIMEOUT_MS))
}

export interface ProxyDeadline {
  signal: AbortSignal
  didTimeout(): boolean
  clear(): void
}

export function startProxyDeadline(timeoutMs: unknown): ProxyDeadline {
  const controller = new AbortController()
  let timedOut = false
  const timer = setTimeout(() => {
    timedOut = true
    controller.abort()
  }, resolveProxyTimeoutMs(timeoutMs))
  return {
    signal: controller.signal,
    didTimeout: () => timedOut,
    clear: () => clearTimeout(timer)
  }
}
