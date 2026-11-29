import { describe, expect, it } from 'vitest'
import {
  DEFAULT_MARKDOWN_TAG_RULES,
  findMarkdownTagHighlights,
  parseMarkdownTagRules
} from './markdown-tag-highlights'

describe('Markdown tag highlights', () => {
  it('accepts custom hex colors while rejecting CSS injection and malformed values', () => {
    const custom = { visual: { foreground: '#1d4ed8', background: '#dbeafe', bold: true } }
    expect(parseMarkdownTagRules(custom)).toEqual(custom)
    expect(findMarkdownTagHighlights('[visual:动画]', custom)[0].style).toEqual(custom.visual)
    expect(
      parseMarkdownTagRules({
        visual: { color: 'blue', foreground: '#abc', background: '#1234', bold: false }
      })
    ).not.toBeNull()
    for (const background of [
      'red',
      '#12',
      '#12345',
      '#1234567',
      '#123456789',
      'url(https://example.com)',
      '#fff;display:none',
      '<style>',
      null
    ]) {
      expect(parseMarkdownTagRules({ visual: { background, bold: true } })).toBeNull()
    }
    expect(parseMarkdownTagRules({ visual: { bold: true } })).toBeNull()
  })
  it('matches configured literal tags without changing adjacent Markdown or code examples', () => {
    const content = [
      '[visual:ppt:动画]<br/> [screen:录制] [unknown:ignored]',
      '`[visual:inline]` and ``[visual:with ` tick]``',
      '```markdown',
      '[visual:fenced]',
      '```',
      '\\[visual:escaped] \\\\[visual:literal]',
      '[visual:unclosed',
      '[visual:last]'
    ].join('\n')
    const rules = {
      ...DEFAULT_MARKDOWN_TAG_RULES,
      screen: { color: 'green' as const, bold: false }
    }
    expect(
      findMarkdownTagHighlights(content, rules).map(({ start, end, style }) => [
        content.slice(start, end),
        style
      ])
    ).toEqual([
      ['[visual:ppt:动画]', { color: 'blue', bold: true }],
      ['[screen:录制]', { color: 'green', bold: false }],
      ['[visual:literal]', { color: 'blue', bold: true }],
      ['[visual:last]', { color: 'blue', bold: true }]
    ])
  })

  it('validates the bounded palette configuration and allows disabling all tags', () => {
    expect(parseMarkdownTagRules({})).toEqual({})
    expect(parseMarkdownTagRules(DEFAULT_MARKDOWN_TAG_RULES)).toEqual(DEFAULT_MARKDOWN_TAG_RULES)
    for (const invalid of [
      null,
      [],
      { '.*': { color: 'blue', bold: true } },
      { visual: { color: 'red', bold: true } },
      { visual: { color: 'blue', bold: 'true' } },
      { visual: { color: 'blue', bold: true, css: 'anything' } }
    ]) {
      expect(parseMarkdownTagRules(invalid)).toBeNull()
    }
    expect(findMarkdownTagHighlights('[visual:a]', {})).toEqual([])
    expect(
      findMarkdownTagHighlights('[visual:a]'.repeat(100_001), DEFAULT_MARKDOWN_TAG_RULES)
    ).toEqual([])
  })
})
