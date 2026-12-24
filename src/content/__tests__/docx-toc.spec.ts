// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { collectDocxToc } from '../docx-toc'

function article(paragraphs: string) {
  const wrapper = document.createElement('div')
  wrapper.innerHTML = `<section class="docx"><article>${paragraphs}</article></section>`
  return wrapper
}

describe('collectDocxToc', () => {
  it('uses Word paragraph heading styles and preserves their hierarchy', () => {
    const document = article('<p class="docx_1">检查</p><p class="docx_2">轮胎</p><p>普通段落</p>')
    expect(collectDocxToc(document, [
      { target: 'p', cssName: 'docx_1', paragraphProps: { outlineLevel: 0 } },
      { target: 'p', cssName: 'docx_2', name: 'Heading 2' }
    ])).toEqual([
      { id: 'word-section-1', text: '检查', depth: 2 },
      { id: 'word-section-2', text: '轮胎', depth: 3 }
    ])
    expect(document.querySelector('#word-section-2')?.getAttribute('aria-level')).toBe('3')
  })

  it('recognizes numbered bold sections in manually formatted documents', () => {
    const wrapper = article(`
      <p style="font-size:24px;font-weight:700">文章标题</p>
      <p style="font-size:18px">这是一段普通正文，用于解释设备检查时应留意哪些情况。</p>
      <p style="font-size:18px;font-weight:700">一、检查轮胎</p>
      <p style="font-size:18px">1. 记录检查结果</p>
    `)
    document.body.append(wrapper)
    try {
      expect(collectDocxToc(wrapper)).toEqual([{ id: 'word-section-1', text: '一、检查轮胎', depth: 2 }])
    } finally {
      wrapper.remove()
    }
  })
})
