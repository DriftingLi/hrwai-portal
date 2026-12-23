import { afterEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_PROXY_TIMEOUT_MS, resolveProxyTimeoutMs, startProxyDeadline } from '../proxyTimeout'

afterEach(() => { vi.useRealTimers() })

describe('proxy timeout configuration', () => {
  it('defaults to eight seconds for missing or unusable values', () => {
    expect(DEFAULT_PROXY_TIMEOUT_MS).toBe(8000)
    for (const value of [undefined, null, '', '  ', 0, -1, Number.NaN, Number.POSITIVE_INFINITY, 'soon', true, {}]) {
      expect(resolveProxyTimeoutMs(value)).toBe(8000)
    }
  })

  it('accepts positive environment strings and bounds overflowing timers', () => {
    expect(resolveProxyTimeoutMs(120)).toBe(120)
    expect(resolveProxyTimeoutMs('2500')).toBe(2500)
    expect(resolveProxyTimeoutMs('1500.9')).toBe(1500)
    expect(resolveProxyTimeoutMs(Number.MAX_SAFE_INTEGER)).toBe(2_147_483_647)
  })
})

describe('proxy deadline', () => {
  it('aborts at the default 8000 ms and marks the timeout with a boolean', () => {
    vi.useFakeTimers()
    const deadline = startProxyDeadline(undefined)
    expect(deadline.signal.aborted).toBe(false)
    vi.advanceTimersByTime(7999)
    expect(deadline.signal.aborted).toBe(false)
    expect(deadline.didTimeout()).toBe(false)
    vi.advanceTimersByTime(1)
    expect(deadline.signal.aborted).toBe(true)
    expect(deadline.didTimeout()).toBe(true)
    deadline.clear()
  })

  it('does not abort after a completed response clears the deadline', () => {
    vi.useFakeTimers()
    const deadline = startProxyDeadline(100)
    deadline.clear()
    vi.advanceTimersByTime(1000)
    expect(deadline.signal.aborted).toBe(false)
    expect(deadline.didTimeout()).toBe(false)
  })

  it('keeps the bounded maximum as a real delay, not a 1 ms overflow', () => {
    vi.useFakeTimers()
    const deadline = startProxyDeadline(Number.MAX_SAFE_INTEGER)
    vi.advanceTimersByTime(2_147_483_646)
    expect(deadline.signal.aborted).toBe(false)
    vi.advanceTimersByTime(1)
    expect(deadline.signal.aborted).toBe(true)
    expect(deadline.didTimeout()).toBe(true)
    deadline.clear()
  })
})
