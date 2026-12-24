import { describe, expect, it } from 'vitest'
import { addHeadingIds, extractToc, renderMarkdown } from '../markdown'

describe('renderMarkdown', () => {
  it('renders headings and paragraphs', () => {
    const html = renderMarkdown('# 标题\n\n正文段落')
    expect(html).toContain('<h1>标题</h1>')
    expect(html).toContain('<p>正文段落</p>')
  })

  it('renders images and links', () => {
    const html = renderMarkdown('![图](/static/uploads/featured/a.webp) 和 [链接](https://x.com)')
    expect(html).toContain('<img src="/static/uploads/featured/a.webp"')
    expect(html).toContain('<a href="https://x.com">')
  })

  it('returns an empty string for empty input', () => {
    expect(renderMarkdown('')).toBe('')
  })

  it('falls back to the source text when parsing throws', () => {
    const broken = '```\n未闭合代码块'
    expect(renderMarkdown(broken)).toBeTruthy()
  })
})

// 表格对齐（2026-11）：GFM 对齐说明符被 marked 渲染成 th/td 的 align 属性，
// CSS 侧用 :not([align]) 让位，见 assets/css/markdown.css。
describe('renderMarkdown tables', () => {
  it('keeps GFM alignment attributes on th/td', () => {
    const html = renderMarkdown(['| 左 | 中 | 右 |', '| :-- | :-: | --: |', '| a | b | c |'].join('\n'))
    expect(html).toContain('<table>')
    expect(html).toContain('align="left"')
    expect(html).toContain('align="center"')
    expect(html).toContain('align="right"')
  })

  it('renders real tables instead of degrading to source text', () => {
    const html = renderMarkdown(['| 故障码 | 含义 |', '| --- | --- |', '| E01 | 电池欠压 |'].join('\n'))
    expect(html).toContain('<table>')
    expect(html).toContain('<th>故障码</th>')
    expect(html).toContain('<td>电池欠压</td>')
    expect(html).not.toContain('| 故障码 |')
  })
})

describe('addHeadingIds', () => {
  it('adds ids to h2/h3 only, leaving h1/h4 alone', () => {
    const html = addHeadingIds('<h1>标题一</h1><h2>章节A</h2><h3>小节</h3><h4>忽略</h4>')
    expect(html).toContain('<h1>标题一</h1>')
    expect(html).toContain('<h2 id="章节a">章节A</h2>')
    expect(html).toContain('<h3 id="小节">小节</h3>')
    expect(html).toContain('<h4>忽略</h4>')
  })

  it('suffixes duplicate headings to keep ids unique', () => {
    const html = addHeadingIds('<h2>优势</h2><h2>优势</h2><h2>优势</h2>')
    expect(html).toContain('id="优势"')
    expect(html).toContain('id="优势-1"')
    expect(html).toContain('id="优势-2"')
  })

  it('falls back to section for symbol-only or empty headings', () => {
    expect(addHeadingIds('<h2>!!!</h2>')).toContain('id="section"')
  })

  it('does not touch headings that already have attributes', () => {
    const html = addHeadingIds('<h2 id="keep">已有</h2>')
    expect(html).toBe('<h2 id="keep">已有</h2>')
  })

  it('handles multi-line heading content', () => {
    const html = addHeadingIds('<h2>多行\n标题</h2>')
    expect(html).toContain('<h2 id="多行-标题">多行\n标题</h2>')
  })
})

describe('extractToc', () => {
  it('extracts h2/h3 entries and depth in document order', () => {
    const html = addHeadingIds('<h2>章节A</h2><p>正文</p><h3>小节A1</h3><h2>章节B</h2>')
    expect(extractToc(html)).toEqual([
      { id: '章节a', text: '章节A', depth: 2 },
      { id: '小节a1', text: '小节A1', depth: 3 },
      { id: '章节b', text: '章节B', depth: 2 }
    ])
  })

  it('skips headings without ids or with empty text', () => {
    const html = '<h2 id="a">有锚点</h2><h2>无锚点</h2><h3 id="b">   </h3>'
    expect(extractToc(html)).toEqual([{ id: 'a', text: '有锚点', depth: 2 }])
  })

  it('returns an empty array when there are no headings', () => {
    expect(extractToc('')).toEqual([])
    expect(extractToc('<p>无标题</p>')).toEqual([])
  })

  it('strips nested inline tags from heading text', () => {
    const html = addHeadingIds('<h2><strong>重点</strong>标题</h2>')
    expect(extractToc(html)).toEqual([{ id: '重点标题', text: '重点标题', depth: 2 }])
  })
})
