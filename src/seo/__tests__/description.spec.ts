import { describe, it, expect } from 'vitest'
import { seoDescription } from '../description'

describe('seoDescription', () => {
  it('returns an empty string for empty values', () => {
    expect(seoDescription('')).toBe('')
    expect(seoDescription(null)).toBe('')
    expect(seoDescription(undefined)).toBe('')
    expect(seoDescription('   \n  ')).toBe('')
  })

  it('collapses newlines and extra whitespace', () => {
    expect(seoDescription(' 第一段\n\n第二段  第三段 ')).toBe('第一段 第二段 第三段')
  })

  it('returns short text unchanged', () => {
    expect(seoDescription('摘要')).toBe('摘要')
  })

  it('truncates long text by code point and appends an ellipsis', () => {
    const long = '一'.repeat(200)
    const result = seoDescription(long, 120)
    expect(Array.from(result).length).toBe(121)
    expect(result.endsWith('…')).toBe(true)
  })

  it('does not split an emoji in the middle', () => {
    const long = '🤖'.repeat(200)
    const result = seoDescription(long, 120)
    expect(Array.from(result).length).toBe(121)
    expect(result).toBe(`${'🤖'.repeat(120)}…`)
  })
})
