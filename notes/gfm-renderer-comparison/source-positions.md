# Source positions are out of scope

This project does not measure whether parsers report correct source positions, such as the line and column range of each link or heading. [#7](https://github.com/privatenumber/gfm-renderer-comparison/issues/7) proposed it. This note records why it was rejected for this project, as researched on Sat Nov 28 2026.

## Decision

Do not add a position score here. A position benchmark belongs in a separate project that has its own ground truth.

## Why

- **There is no ground truth to compare against.** Every score in this project measures agreement with GitHub's HTML. GitHub returns no positions. The CommonMark spec does not define node ranges either, so each parser has its own conventions. Examples: whether the end of a range is inclusive, whether a column counts bytes, UTF-16 units, or characters, and whether a setext heading ends at its underline.
- **Most renderers would have no score.** Of the 19 renderers, 8 expose positions in some form. 4 report them for inline nodes such as links: remark (mdast `position`), markdown-rs (`to_mdast()`), comrak (`sourcepos`), and pulldown-cmark (`into_offset_iter()`). Among the others:
  - commonmark.js has block positions only ([commonmark.js#155](https://github.com/commonmark/commonmark.js/issues/155)).
  - markdown-it has block line ranges only (`token.map`).
  - The cmark-gfm npm binding emits block `data-sourcepos` attributes only.
  - micromark exposes the same engine as remark.
  - marked, md4w, md4x, and the small parsers have no positions.
- **The strategies that scale need tools this project does not have.** Two candidate sources of expected ranges both fail on their own:
  - **One reference parser:** it scores 100% by definition, and its bugs count against every other parser. cmark-gfm, the natural reference, has open position bugs ([cmark-gfm#222](https://github.com/github/cmark-gfm/issues/222), [cmark#660](https://github.com/commonmark/cmark/issues/660)).
  - **Agreement across parsers:** parsers that share code share bugs. comrak inherits cmark-gfm's line shift after a reference definition, and remark, micromark, and markdown-rs are one family.
  - Generated documents with a differential check scale well, but they need a classifier for disagreements. [gfm-comments](https://github.com/privatenumber/gfm-comments/blob/4caad9412d970766083199224502dec3673ab71b/notes/gfm-comments/links.md#verification) already has one.
- **None of the existing machinery applies.** [`compare()`](../../lib/compare.ts) diffs HTML tokens, and the `Renderer` type exposes only `render()`. Each Rust adapter would need a new N-API export, and cmark-gfm would need a different binding to get inline positions.

## Evidence that positions and HTML accuracy diverge

From #7: comrak 0.54.0 matches cmark-gfm's HTML closely, but `printf '[r]: /u\n[r]\n' | comrak --gfm --sourcepos` reports the link on line 1, the definition's line, instead of line 2. cmark-gfm 0.29.0.gfm.13 reports the same position. cmark fixed this bug in [cmark#663](https://github.com/commonmark/cmark/pull/663) (merged Wed Nov 25 2026). A reader who chooses a parser for in-place source editing from this project's HTML ranking can therefore choose one with wrong positions.

## When to re-evaluate

- A position ground truth that does not depend on one parser becomes available, such as a hand-annotated corpus with written conventions.
- Most of the compared renderers expose inline positions.
- A separate position benchmark exists, so this README can link to it.
