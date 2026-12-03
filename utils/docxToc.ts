import type { TocItem } from './markdown'

export interface WordParagraphStyle {
  cssName?: string
  name?: string | null
  id?: string | null
  target?: string | null
  paragraphProps?: { outlineLevel?: number }
}

function headingDepth(style: WordParagraphStyle): TocItem['depth'] | undefined {
  const level = style.paragraphProps?.outlineLevel
  if (level !== undefined) return level < 9 ? (level === 0 ? 2 : 3) : undefined
  const namedLevel = [style.name, style.id]
    .map(name => name?.match(/^(?:heading|标题|заголовок)\s*([1-9])$/iu)?.[1])
    .find(Boolean)
  if (namedLevel) return namedLevel === '1' ? 2 : 3
}

function paragraphTypography(paragraph: HTMLParagraphElement) {
  const walker = document.createTreeWalker(paragraph, NodeFilter.SHOW_TEXT)
  let fontSize = 0
  let bold = true
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (!node.textContent?.trim() || !node.parentElement) continue
    const style = getComputedStyle(node.parentElement)
    fontSize = Math.max(fontSize, parseFloat(style.fontSize))
    bold &&= Number(style.fontWeight) >= 600
  }
  return { fontSize, bold }
}

export function collectDocxToc(container: HTMLElement, styles: WordParagraphStyle[] = []): TocItem[] {
  const depths = new Map<string, TocItem['depth']>()
  for (const style of styles) {
    if (style.target !== 'p' || !style.cssName) continue
    const depth = headingDepth(style)
    if (depth) depths.set(style.cssName, depth)
  }

  const paragraphs = [...container.querySelectorAll<HTMLParagraphElement>('section.docx > article > p')]
    .map(element => ({
      element,
      text: (element.textContent ?? '').replace(/\s+/gu, ' ').trim(),
      depth: [...element.classList].map(name => depths.get(name)).find(Boolean)
    }))
    .filter(({ text }) => text)
  const styled = paragraphs.flatMap(({ element, text, depth }) => depth ? [{ element, text, depth }] : [])

  // Some imported documents style headings by hand. Prefer fully bold short lines
  // with section numbering or type larger than the main prose.
  const visuallyStyled = styled.length ? [] : paragraphs.map(paragraph => ({
    ...paragraph,
    ...paragraphTypography(paragraph.element)
  }))
  const lengthsBySize = new Map<number, number>()
  for (const { fontSize, text } of visuallyStyled) {
    lengthsBySize.set(fontSize, (lengthsBySize.get(fontSize) ?? 0) + text.length)
  }
  const proseSize = [...lengthsBySize].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 0
  const headings = styled.length ? styled : visuallyStyled.flatMap(({ element, text, fontSize, bold }, index) => {
    if (text.length > 90 || element.querySelector('img') || /[。！？!?；;：:]$/u.test(text)) return []
    const numbered = /^(?:[一二三四五六七八九十]+、|\d{1,2}[.)、]\s*)/u.test(text)
    if (index === 0 && !numbered) return []
    if (!bold || (!numbered && fontSize <= proseSize)) return []
    return [{ element, text, depth: 2 as const }]
  })

  return headings.map(({ element, text, depth }, index) => {
    element.id ||= `word-section-${index + 1}`
    element.setAttribute('role', 'heading')
    element.setAttribute('aria-level', String(depth))
    return { id: element.id, text, depth }
  })
}
