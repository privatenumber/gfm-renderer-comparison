# GitHub ground truth: which rendering the API set measures

The API accuracy table compares each renderer with GitHub's `POST /markdown` output in `mode: gfm` ([`scripts/fetch-github-api.ts`](../../scripts/fetch-github-api.ts)). This note records what that mode renders, how it differs from the other GitHub renderings, and why the project keeps it while configuring renderers for soft line breaks. Researched on Sat Nov 28 2026.

## Decision

- Keep `mode: gfm` as the API ground truth.
- Keep renderers configured with soft line breaks, as [CONTRIBUTING.md](../../CONTRIBUTING.md) requires.
- Describe the API set as GitHub's comment rendering, not as README rendering.

## What each GitHub rendering does

The 112 API corpus cases that existed before `commonmark/no-smart-punctuation` and `edge/heading-attributes-literal` were added were rendered three ways and compared with [`compare()`](../../lib/compare.ts) against the cached `mode: gfm` HTML:

| Rendering | How it was fetched | Cases structurally equal to `mode: gfm` | Main differences from `mode: gfm` |
| - | - | - | - |
| `mode: gfm` | `POST /markdown` | 112 (the reference) | none |
| Repository file, as GitHub shows a `.md` file or README | `GET /repos/{owner}/{repo}/contents/{path}` with `Accept: application/vnd.github.html`, for the corpus files on a pushed branch | 70, after removing the `<article>` wrapper and `dir="auto"` | Soft breaks stay soft (5 cases). `@mentions` are not linked. The other differences are interface markup and per-render hashes (footnote ids, math `data-run-id`, camo image URLs): `<div class="markdown-heading">` around headings with an anchor link, copy-button `<div>`s around code blocks, and no `role="table"` or `notranslate` classes. |
| `mode: markdown` (the API default) | `POST /markdown` | 63 | No task lists, alerts, or math. Heading wrappers like the file rendering. |

The [API documentation](https://docs.github.com/en/rest/markdown/markdown) does not describe what each mode renders. It says only that `/markdown/raw` renders "in plain format like a README.md file", which the file rendering above contradicts: repository files do render tables, task lists, and alerts.

So the parse in `mode: gfm` matches the repository-file parse for every GFM construct in the corpus, except two comment behaviors: soft breaks become `<br>`, and `@mentions` become links.

## Why keep `mode: gfm`

- **Its HTML has no interface markup.** The file rendering adds heading wrappers and copy-button `<div>`s that no Markdown renderer produces. They would lower every renderer's score on every heading and code block, and the lower scores would say nothing about parsing.
- **Fetching stays local.** The file rendering needs each case committed and pushed to a branch before its HTML can be fetched. `mode: gfm` renders the text directly.
- **`mode: markdown` is no closer to repository files.** It drops task lists, alerts, and math, which repository files render.

## Why renderers keep soft line breaks

GitHub's comment behavior and the GFM spec disagree on soft breaks, and the renderers can be configured for only one of them:

- **Repository files and the GFM spec keep soft breaks.** With hard breaks on, the GFM spec table would lose 66 structural matches each for comrak, cmark-gfm, markdown-it, and marked, 58 for md4w, and 50 for hoedown.
- **The API set would gain little, and the gain is the same for every renderer.** Hard breaks raise each of those renderers' API mean similarity by about 0.0014, and their structural matches by 5. The ranking does not change.

showdown's `github` flavor turned on `simpleLineBreaks`, which made it the only renderer with hard breaks. It gained 4 API structural matches that the other renderers could not get under the same rule, so its adapter turns the option off.

## When to re-evaluate

- GitHub changes `mode: gfm` to keep soft breaks, or adds a mode that matches repository files without interface markup.
- The project adds a separate table for comment rendering. In that table, hard breaks and linked mentions would be the target.
