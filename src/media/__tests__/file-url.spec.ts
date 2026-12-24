import { describe, it, expect } from 'vitest'
import { resolveFileUrl } from '../file-url'

describe('resolveFileUrl', () => {
  it('returns an empty string for empty values', () => {
    expect(resolveFileUrl(null)).toBe('')
    expect(resolveFileUrl(undefined)).toBe('')
    expect(resolveFileUrl('')).toBe('')
  })

  it('keeps absolute https URLs unchanged', () => {
    const url = 'https://cdn.example.com/featured/x.webp'
    expect(resolveFileUrl(url)).toBe(url)
  })

  it('keeps site-absolute paths unchanged', () => {
    expect(resolveFileUrl('/static/uploads/featured/x.webp')).toBe('/static/uploads/featured/x.webp')
  })

  it('adds a leading slash to bare relative paths', () => {
    expect(resolveFileUrl('uploads/featured/x.webp')).toBe('/uploads/featured/x.webp')
  })
})
