import { useState } from 'react'
import type React from 'react'
import type { GlobalSettings } from '../../../../../shared/settings/global-settings-types'
import {
  DEFAULT_MARKDOWN_TAG_RULES,
  parseMarkdownTagRules
} from '../../../../../shared/markdown/markdown-tag-highlights'
import { useTranslate } from '@/i18n/use-translate'
import { Button } from '../../ui/button'
import { Label } from '../../ui/label'
import { Textarea } from '../../ui/textarea'
import { SearchableSetting } from '../section-layout/SearchableSetting'
import { GENERAL_SETTING_ANCHORS } from '../general/general-setting-anchors'

export function MarkdownTagHighlightsSetting({
  settings,
  updateSettings
}: {
  settings: Pick<GlobalSettings, 'markdownTagHighlights'>
  updateSettings: (updates: Partial<GlobalSettings>) => void
}): React.JSX.Element {
  const t = useTranslate()
  const saved = JSON.stringify(
    settings.markdownTagHighlights ?? DEFAULT_MARKDOWN_TAG_RULES,
    null,
    2
  )
  const [draftState, setDraftState] = useState({ saved, draft: saved })
  if (draftState.saved !== saved) {
    setDraftState({ saved, draft: saved })
  }
  const draft = draftState.saved === saved ? draftState.draft : saved
  let parsed: ReturnType<typeof parseMarkdownTagRules> = null
  try {
    parsed = draft.length <= 8192 ? parseMarkdownTagRules(JSON.parse(draft)) : null
  } catch {
    /* Invalid drafts stay local. */
  }
  const title = t('settings.editor.markdownTags.title', 'Markdown tag highlights')
  const description = t(
    'settings.editor.markdownTags.description',
    'Style [tag:content] in the source editor. Use color for a preset (blue, green, amber, purple, pink), or background and foreground for custom hex colors such as #dbeafe and #1d4ed8. Set bold to true or false. Use {} to disable. Up to 32 tags. Inline code and top-level fenced blocks are excluded.'
  )
  return (
    <SearchableSetting
      id={GENERAL_SETTING_ANCHORS.markdownTags}
      title={title}
      description={description}
      keywords={['markdown', 'tag', 'highlight', 'visual', 'syntax', 'json']}
      className="space-y-2 py-3"
    >
      <Label htmlFor="markdown-tag-rules">{title}</Label>
      <p id="markdown-tag-rules-help" className="text-xs text-muted-foreground">
        {description}
      </p>
      <Textarea
        id="markdown-tag-rules"
        variant="code"
        rows={8}
        maxLength={8192}
        aria-describedby={
          parsed ? 'markdown-tag-rules-help' : 'markdown-tag-rules-help markdown-tag-rules-error'
        }
        aria-invalid={!parsed}
        spellCheck={false}
        value={draft}
        onChange={(event) => setDraftState({ saved, draft: event.target.value })}
      />
      {!parsed && (
        <p id="markdown-tag-rules-error" role="alert" className="text-xs text-destructive">
          {t(
            'settings.editor.markdownTags.invalid',
            'Enter valid tag styles. Example: {"visual":{"background":"#dbeafe","foreground":"#1d4ed8","bold":true}}. Custom colors must use #RGB, #RGBA, #RRGGBB or #RRGGBBAA.'
          )}
        </p>
      )}
      <Button
        size="sm"
        disabled={!parsed || draft === saved}
        onClick={() => {
          if (parsed) {
            updateSettings({ markdownTagHighlights: parsed })
          }
        }}
      >
        {t('settings.editor.markdownTags.apply', 'Apply tag styles')}
      </Button>
    </SearchableSetting>
  )
}
