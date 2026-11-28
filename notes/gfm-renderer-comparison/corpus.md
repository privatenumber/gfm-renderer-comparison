# Corpus cases

Each corpus case is a Markdown file, `corpus/<category>/<id>.md`, with GitHub's rendering cached beside it as `<id>.html` by `pnpm fetch:github`. [`loadCases()`](../../lib/corpus.ts) trims each file, so leading and trailing blank lines are not part of a case.

## GitHub is the target, even where it differs from the spec

The API accuracy table measures agreement with GitHub, not spec conformance. Some cases record GitHub output that CommonMark or other reference parsers disagree with. A renderer that follows the spec loses points on those cases. That is intended: the question this table answers is "does it render like GitHub". The GFM spec table answers the conformance question.

Known cases where GitHub's output differs from the spec reading or from other reference parsers, observed with the GitHub `/markdown` API (`mode: gfm`) on Sat Nov 28 2026:

| Case | GitHub | Other references |
| - | - | - |
| [`edge/list-item-only-reference-definition`](../../corpus/edge/list-item-only-reference-definition.md) | The list item is empty, and `[y](u)` after two blank lines becomes an indented code block. | commonmark.js and markdown-it keep `[y](u)` in the item as a link. Upstream md4c changed to the same reading in [`205b7f7`](https://github.com/mity/md4c/commit/205b7f758a096dd5492bb37a15af6d4229be626f) (Tue Oct 13 2026, not released), "retain content after a consumed link reference definition". |
| [`edge/entity-in-link-destination`](../../corpus/edge/entity-in-link-destination.md), link `c` | `[c](a?q=\&amp;)` gives `href` `a?q=&`: the entity is decoded even after a backslash. | commonmark.js, micromark, and markdown-it treat `\&` as an escaped `&`, so the `href` is `a?q=&amp;`. |
| [`gfm/tasklist-reference-label`](../../corpus/gfm/tasklist-reference-label.md) | `- [x] item` with a `[x]: /url` definition renders a link, not a checkbox. The case puts the definition directly after the list. A separate probe, with a paragraph between the list and the definition, also rendered a link. The order with the definition before the list was not checked. | The cmark-gfm npm package, which vendors 0.29.0.gfm.0, renders a checkbox. comrak renders the link, like GitHub. |

## Categories

- `commonmark`: one core CommonMark construct per case.
- `gfm`: one GFM extension per case: tables, task lists, strikethrough, autolinks, and tagfilter.
- `github`: GitHub features outside the GFM spec, such as alerts, footnotes, mentions, emoji, and math.
- `edge`: interactions between constructs, and inputs where renderers are known to disagree.
- `markdown-in-html` and `comments`: Markdown next to raw HTML, and HTML comments.

A new case goes in the category of the feature it tests. When it tests an interaction or a known disagreement, it goes in `edge`.
