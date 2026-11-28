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
| markdown-rs | `allow_dangerous_html: true` | `Options::gfm()` escapes raw HTML. The adapter's comment said it passed raw HTML through. Spec structural matches went from 582 to 649 of 672, measured before the scoring changes in [scoring.md](./scoring.md). |
| md4w | `PERMISSIVE_EMAIL_AUTO_LINKS` | The GFM autolink extension links email addresses. |
| comrak | `alerts`, `shortcodes`, `tasklist_classes`, `gfm_quirks` | GitHub renders alerts and emoji, adds task-list classes, and runs cmark-gfm, whose quirks `gfm_quirks` copies. `tasklist_classes` lowered spec examples 279 and 280 from 1.000 to 0.884. Both are tagged `disabled` upstream and are no longer scored (see [scoring.md](./scoring.md#spec-example-selection)), so the option no longer costs any spec score. |
| showdown | `noHeaderId`, `tablesHeaderId: false`, `ellipsis: false`, `encodeEmails: false`, `simpleLineBreaks: false` | Its `github` flavor adds table-header ids and `<br>` for soft breaks. showdown's defaults add heading ids, smart ellipses, and entity-encoded email links. GitHub's HTML has none of these, and this project's rule excludes `<br>` for soft breaks. |
| pulldown-cmark | no `ENABLE_HEADING_ATTRIBUTES` | GitHub renders `# a {#id}` braces literally. |
| hoedown | `HOEDOWN_EXT_SPACE_HEADERS` | CommonMark and GFM require a space after `#`. |

Two corpus cases were added so that these settings show up in scores: `commonmark/no-smart-punctuation` and `edge/heading-attributes-literal`. Before them, no case had `...`, `--`, or `{#id}`, so showdown's ellipses and pulldown-cmark's heading attributes never lowered a score.

## Options measured and rejected

- **Math** (comrak `math_dollars`, pulldown-cmark `ENABLE_MATH`, md4w `LATEX_MATH_SPANS`, markdown-rs math): each one lowers the API score. GitHub keeps the raw `$...$` text inside `<math-renderer>`, so plain text matches better than an engine's math markup. comrak `github/math-block` went from 0.737 to 0.476.
- **`<pre lang>` output** (comrak `github_pre_lang`, cmark-gfm `githubPreLang`): no API change, and 6 fewer spec structural matches each. GitHub writes `<div class="highlight">`, not `<pre lang>`.
- **hoedown without `NO_INTRA_EMPHASIS`:** kept on, although removing it raises both means. GitHub emphasizes intraword `*` (`foo*bar*baz`) but not intraword `_` (`foo_bar_baz`), and hoedown's flag controls both together.
  - **Corpus effect of removing it:** spec mean 0.8210 to 0.8248 (about 26 examples better, 16 worse, 1 fewer structural match), and API mean 0.7931 to 0.7937. `commonmark/intraword-emphasis` rose from 0.45 to 0.82, because it has two intraword `*` and one intraword `_`. `github/math-block` fell from 0.74 to 0.43.
  - **Why it stays on:** without it, `my_config_value` renders as `my<em>config</em>value`. In 262 READMEs under `node_modules`, with code removed, intraword `_` appeared 48 times in 3 files, and intraword `*` 0 times. Getting `snake_case` names right matters more for real documents than the corpus's 2-to-1 mix suggests.
- **evilstreak `markdown` with the Maruku dialect:** tables raise the API mean by 0.052, but it returns an empty string for `edge/unicode-text`. The adapter is a no-GFM baseline.

## Behaviors that no option turns off

- md4w adds an anchor link to every heading.
- md4x parses `{#id .cls}` heading attributes and has no parser flags.
- pulldown-cmark has no GFM URL autolinks.

## When to re-evaluate

- An engine upgrade adds or renames options. Check its changelog for options that match GitHub's output.
- A new adapter is added. Apply the rules above, and check that its output for `commonmark/no-smart-punctuation`, `edge/heading-attributes-literal`, and `gfm/autolink-email` matches GitHub.
