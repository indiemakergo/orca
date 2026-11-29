import { createMarkdownCodeSpanScanner } from './markdown-code-span-scanner'
import { createMarkdownFenceRangeCursor, getMarkdownFenceRanges } from './markdown-fence-scanner'

export const MARKDOWN_TAG_COLORS = ['blue', 'green', 'amber', 'purple', 'pink'] as const
export type MarkdownTagStyle = {
  color?: (typeof MARKDOWN_TAG_COLORS)[number]
  foreground?: string
  background?: string
  bold: boolean
}
export type MarkdownTagRules = Record<string, MarkdownTagStyle>
export type MarkdownTagHighlightSettings = { markdownTagHighlights?: MarkdownTagRules }
export const DEFAULT_MARKDOWN_TAG_RULES: MarkdownTagRules = {
  visual: { color: 'blue', bold: true }
}
export const MAX_MARKDOWN_TAG_DOCUMENT_LENGTH = 1_000_000
const MAX_TAG_HIGHLIGHTS = 5_000
const TAG_NAME = /^[A-Za-z][A-Za-z0-9_-]{0,31}$/
const HEX_COLOR = /^#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i

function isHexColor(value: unknown): value is string {
  return typeof value === 'string' && HEX_COLOR.test(value)
}

export function parseMarkdownTagRules(value: unknown): MarkdownTagRules | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return null
  }
  const entries: [string, unknown][] = Object.entries(value)
  if (entries.length > 32) {
    return null
  }
  const result: MarkdownTagRules = {}
  for (const [tag, style] of entries) {
    if (!TAG_NAME.test(tag) || !style || typeof style !== 'object' || Array.isArray(style)) {
      return null
    }
    if (
      Object.keys(style).some(
        (key) => !['color', 'bold', 'foreground', 'background'].includes(key)
      ) ||
      !('bold' in style) ||
      typeof style.bold !== 'boolean'
    ) {
      return null
    }
    const color =
      'color' in style
        ? MARKDOWN_TAG_COLORS.find((candidate) => candidate === style.color)
        : undefined
    if (
      ('color' in style && !color) ||
      ('foreground' in style && !isHexColor(style.foreground)) ||
      ('background' in style && !isHexColor(style.background)) ||
      (!color && !('foreground' in style) && !('background' in style))
    ) {
      return null
    }
    result[tag] = {
      ...(color ? { color } : {}),
      ...('foreground' in style && isHexColor(style.foreground)
        ? { foreground: style.foreground }
        : {}),
      ...('background' in style && isHexColor(style.background)
        ? { background: style.background }
        : {}),
      bold: style.bold
    }
  }
  return result
}

export type MarkdownTagHighlight = { start: number; end: number; style: MarkdownTagStyle }

export function findMarkdownTagHighlights(
  content: string,
  rules: MarkdownTagRules
): MarkdownTagHighlight[] {
  if (
    content.length > MAX_MARKDOWN_TAG_DOCUMENT_LENGTH ||
    Object.keys(rules).length === 0 ||
    !content.includes('[')
  ) {
    return []
  }
  const inFence = createMarkdownFenceRangeCursor(getMarkdownFenceRanges(content))
  const code = createMarkdownCodeSpanScanner(content)
  const tokens = /\\+|`+|\[([A-Za-z][A-Za-z0-9_-]{0,31}):[^\][\r\n]*\]/g
  const highlights: MarkdownTagHighlight[] = []
  let match: RegExpExecArray | null
  while ((match = tokens.exec(content)) !== null) {
    if (inFence(match.index)) {
      continue
    }
    if (match[0][0] === '\\') {
      if (match[0].length % 2 === 1) {
        tokens.lastIndex += 1
      }
      continue
    }
    if (match[0][0] === '`') {
      tokens.lastIndex = code.findSpanEnd(match.index) ?? tokens.lastIndex
      continue
    }
    const style = Object.hasOwn(rules, match[1]) ? rules[match[1]] : undefined
    if (style) {
      highlights.push({ start: match.index, end: tokens.lastIndex, style })
      if (highlights.length === MAX_TAG_HIGHLIGHTS) {
        break
      }
    }
  }
  return highlights
}
