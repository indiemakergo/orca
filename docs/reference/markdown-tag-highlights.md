# Markdown source tag highlights

In Settings → General → Editor → Markdown tag highlights, apply a JSON object:

```json
{
  "visual": { "background": "#dbeafe", "foreground": "#1d4ed8", "bold": true },
  "screen": { "color": "green", "bold": true }
}
```

Each key matches a literal, case-sensitive `[tag:content]` marker on one line. The colon content can contain further colons and Unicode text. Only the bracketed marker is styled; following text such as `<br/>` keeps normal Markdown highlighting. Tag names start with an ASCII letter and contain up to 32 letters, digits, hyphens or underscores.

Available colors are `blue`, `green`, `amber`, `purple`, and `pink`. Each supplies a tinted background and paired text color in light and dark themes. `bold` must be a boolean. The default rule is `visual` with blue and bold. Apply `{}` to turn highlighting off. The settings apply across local and remote files opened in this client, and survive restarting Orca.

Use `background` and `foreground` for custom hex colors (`#RGB`, `#RGBA`, `#RRGGBB`, or `#RRGGBBAA`). They override the corresponding preset color independently; without a preset, the defaults are transparent background and the editor foreground. Custom colors remain the same in light and dark mode. CSS rules are shared by all occurrences of a tag in an editor and regenerated only when the configuration changes.

Escaped markers, inline code spans, and top-level fenced code blocks are excluded. This only affects the source editor, and does not change saved Markdown, preview rendering, or agent input.

The matcher uses a fixed syntax rather than user-supplied regex. Configuration allows up to 32 tags. Content edits are debounced by 100 ms, documents above one million UTF-16 code units skip tag highlighting, and at most 5,000 markers are decorated per document. Arbitrary CSS and regular expressions are not supported.
