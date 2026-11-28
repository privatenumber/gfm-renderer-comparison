# Adapter options

[CONTRIBUTING.md](../../CONTRIBUTING.md) asks each adapter to configure its engine "as close to GitHub as its options allow". This note records how that rule was applied in an audit of all 19 adapters on Sat Nov 28 2026. Every change was measured with [`compare()`](../../lib/compare.ts) on the API corpus and the GFM spec examples, before and after.

## How an option is chosen

- **Turn an option on when GitHub's output has the behavior,** even if the option lowers the GFM spec score. The spec examples' reference HTML lacks GitHub's additions, such as task-list classes.
- **Turn an option off when GitHub does not support the syntax,** such as heading attributes `{#id}`.
- **Count engine-native GitHub features.** An engine option for alerts, emoji shortcodes, or footnotes is part of that engine. Plugin pipelines are not, except in `marked-github`, which is the composed pipeline on purpose.
- **Keep soft line breaks** for every renderer, even though `mode: gfm` writes `<br>`. See [ground-truth.md](./ground-truth.md).

## Changes from the audit

| Renderer | Option | Why |
| - | - | - |
| markdown-rs | `allow_dangerous_html: true` | `Options::gfm()` escapes raw HTML. The adapter's comment said it passed raw HTML through. Spec structural matches went from 582 to 649 of 672. |
| md4w | `PERMISSIVE_EMAIL_AUTO_LINKS` | The GFM autolink extension links email addresses. |
| comrak | `alerts`, `shortcodes`, `tasklist_classes`, `gfm_quirks` | GitHub renders alerts and emoji, adds task-list classes, and runs cmark-gfm, whose quirks `gfm_quirks` copies. `tasklist_classes` lowers spec examples 279 and 280 from 1.000 to 0.884. |
| showdown | `noHeaderId`, `tablesHeaderId: false`, `ellipsis: false`, `encodeEmails: false`, `simpleLineBreaks: false` | Its `github` flavor adds heading and table-header ids, smart ellipses, and `<br>` for soft breaks, which GitHub's HTML does not have or this project's rule excludes. |
| pulldown-cmark | no `ENABLE_HEADING_ATTRIBUTES` | GitHub renders `# a {#id}` braces literally. |
| hoedown | `HOEDOWN_EXT_SPACE_HEADERS` | CommonMark and GFM require a space after `#`. |

Two corpus cases were added so that these settings show up in scores: `commonmark/no-smart-punctuation` and `edge/heading-attributes-literal`. Before them, no case had `...`, `--`, or `{#id}`, so showdown's ellipses and pulldown-cmark's heading attributes never lowered a score.

## Options measured and rejected

- **Math** (comrak `math_dollars`, pulldown-cmark `ENABLE_MATH`, md4w `LATEX_MATH_SPANS`, markdown-rs math): each one lowers the API score. GitHub keeps the raw `$...$` text inside `<math-renderer>`, so plain text matches better than an engine's math markup. comrak `github/math-block` went from 0.737 to 0.476.
- **`<pre lang>` output** (comrak `github_pre_lang`, cmark-gfm `githubPreLang`): no API change, and 6 fewer spec structural matches each. GitHub writes `<div class="highlight">`, not `<pre lang>`.
- **hoedown without `NO_INTRA_EMPHASIS`:** hoedown cannot treat `*` and `_` separately, so about 20 spec examples got worse.
- **evilstreak `markdown` with the Maruku dialect:** tables raise the API mean by 0.052, but it returns an empty string for `edge/unicode-text`. The adapter is a no-GFM baseline.

## Behaviors that no option turns off

- md4w adds an anchor link to every heading.
- md4x parses `{#id .cls}` heading attributes and has no parser flags.
- pulldown-cmark has no GFM URL autolinks.

## When to re-evaluate

- An engine upgrade adds or renames options. Check its changelog for options that match GitHub's output.
- A new adapter is added. Apply the rules above, and check that its output for `commonmark/no-smart-punctuation`, `edge/heading-attributes-literal`, and `gfm/autolink-email` matches GitHub.
