import { describe, it, expect } from 'vitest'
import { formatDate } from '../format-date'

describe('formatDate', () => {
  it('formats an ISO date as YYYY-MM-DD', () => {
    expect(formatDate('2026-08-01T10:00:00.000000')).toBe('2026-08-01')
  })

  it('returns an empty string for empty or invalid input', () => {
    expect(formatDate('')).toBe('')
    expect(formatDate(null)).toBe('')
    expect(formatDate(undefined)).toBe('')
    expect(formatDate('not-a-date')).toBe('')
  })
})
