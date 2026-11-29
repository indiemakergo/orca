import { useEffect, useId } from 'react'
import type { editor } from 'monaco-editor'
import {
  DEFAULT_MARKDOWN_TAG_RULES,
  MAX_MARKDOWN_TAG_DOCUMENT_LENGTH,
  findMarkdownTagHighlights,
  parseMarkdownTagRules,
  type MarkdownTagRules,
  type MarkdownTagStyle
} from '../../../../../shared/markdown/markdown-tag-highlights'

const TAG_DECORATION_DESCRIPTION = 'markdown-tag-highlight'

export function useMarkdownTagHighlights(
  mountedEditor: editor.IStandaloneCodeEditor | null,
  configuredRules: MarkdownTagRules | undefined
): void {
  const styleOwner = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  useEffect(() => {
    if (!mountedEditor) {
      return
    }
    const rules = parseMarkdownTagRules(configuredRules) ?? DEFAULT_MARKDOWN_TAG_RULES
    const classes = new Map<MarkdownTagStyle, string>()
    const sheet = document.createElement('style')
    const cssRules: string[] = []
    Object.values(rules).forEach((style, index) => {
      const customClass = `markdown-tag-custom-${styleOwner}-${index}`
      const declarations = [
        style.foreground ? `color:${style.foreground}!important` : '',
        style.background ? `background-color:${style.background}!important` : ''
      ]
        .filter(Boolean)
        .join(';')
      classes.set(
        style,
        `markdown-tag-${style.color ?? 'custom'}${declarations ? ` ${customClass}` : ''}${style.bold ? ' markdown-tag-bold' : ''}`
      )
      if (declarations) {
        cssRules.push(`.monaco-editor .${customClass}{${declarations}}`)
      }
    })
    sheet.textContent = cssRules.join('\n')
    if (cssRules.length > 0) {
      document.head.append(sheet)
    }
    const collection = mountedEditor.createDecorationsCollection()
    let timer: ReturnType<typeof setTimeout> | undefined
    const refresh = (): void => {
      const model = mountedEditor.getModel()
      if (
        !model ||
        model.getLanguageId() !== 'markdown' ||
        model.getValueLength() > MAX_MARKDOWN_TAG_DOCUMENT_LENGTH
      ) {
        collection.clear()
        return
      }
      collection.set(
        findMarkdownTagHighlights(model.getValue(), rules).map(({ start, end, style }) => {
          const from = model.getPositionAt(start)
          const to = model.getPositionAt(end)
          return {
            range: {
              startLineNumber: from.lineNumber,
              startColumn: from.column,
              endLineNumber: to.lineNumber,
              endColumn: to.column
            },
            options: {
              description: TAG_DECORATION_DESCRIPTION,
              inlineClassName: classes.get(style),
              inlineClassNameAffectsLetterSpacing: true
            }
          }
        })
      )
    }
    const contentListener = mountedEditor.onDidChangeModelContent(() => {
      clearTimeout(timer)
      timer = setTimeout(refresh, 100)
    })
    const modelListener = mountedEditor.onDidChangeModel(refresh)
    const languageListener = mountedEditor.onDidChangeModelLanguage(refresh)
    refresh()
    return () => {
      clearTimeout(timer)
      contentListener.dispose()
      modelListener.dispose()
      languageListener.dispose()
      collection.clear()
      sheet.remove()
    }
  }, [mountedEditor, configuredRules, styleOwner])
}
