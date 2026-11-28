# Scoring

This note records how [`compare()`](../../lib/compare.ts) and [`computeAccuracy()`](../../lib/report/accuracy.ts) score a renderer, and why. Each section states a decision, the evidence for it, and its effect on the published numbers.

All measurements were taken on Sat Nov 28 2026 on an Apple M2 Max with Node.js 26.13.0, with all 19 renderers loaded. "Before" is commit `1bc3303`; "after" is the change that added this note. Measurement scripts were one-off; the method is described beside each number so it can be rerun.

## Effect on the published numbers

| Renderer | API mean | API structural (of 114) | API rank | Spec mean | Spec structural | Spec rank |
| - | - | - | - | - | - | - |
| marked-github | 0.902 → 0.902 | 57 → 57 | 1 → 1 | 0.977 → 0.982 | 605/672 → 605/660 | 11 → 10 |
| comrak | 0.889 → 0.891 | 49 → 49 | 2 → 2 | 0.991 → 1.000 | 648/672 → 660/660 | 3 → 1 |
| cmark-gfm | 0.869 → 0.870 | 47 → 47 | 3 → 3 | 0.986 → 0.996 | 638/672 → 649/660 | 8 → 2 |
| micromark | 0.867 → 0.868 | 46 → 46 | 4 → 4 | 0.992 → 0.996 | 650/672 → 646/660 | 2 → 2 |
| markdown-rs | 0.866 → 0.867 | 46 → 46 | 5 → 5 | 0.990 → 0.996 | 649/672 → 646/660 | 4 → 2 |
| remark-rehype | 0.865 → 0.867 | 45 → 45 | 6 → 5 | 0.993 → 0.996 | 654/672 → 649/660 | 1 → 2 |
| marked | 0.856 → 0.857 | 45 → 45 | 7 → 7 | 0.982 → 0.986 | 628/672 → 627/660 | 9 → 9 |
| md4x | 0.856 → 0.857 | 44 → 44 | 8 → 7 | 0.988 → 0.993 | 639/672 → 645/660 | 5 → 7 |
| markdown-it | 0.851 → 0.852 | 42 → 42 | 9 → 9 | 0.988 → 0.994 | 636/672 → 643/660 | 6 → 6 |
| pulldown-cmark | 0.841 → 0.842 | 44 → 44 | 10 → 10 | 0.986 → 0.989 | 636/672 → 637/660 | 7 → 8 |
| md4w | 0.835 → 0.837 | 39 → 39 | 11 → 11 | 0.960 → 0.965 | 589/672 → 595/660 | 12 → 12 |
| showdown | 0.799 → 0.800 | 36 → 36 | 12 → 12 | 0.823 → 0.819 | 385/672 → 376/660 | 14 → 14 |
| hoedown | 0.797 → 0.797 | 35 → 35 | 13 → 13 | 0.823 → 0.827 | 375/672 → 377/660 | 13 → 13 |
| commonmark | 0.760 → 0.762 | 42 → 42 | 14 → 14 | 0.977 → 0.982 | 628/672 → 631/660 | 10 → 10 |
| micro-down | 0.695 → 0.694 | 24 → 24 | 15 → 15 | 0.636 → 0.625 | 170/672 → 169/660 | 16 → 16 |
| markdown | 0.654 → 0.643 | 23 → 23 | 16 → 16 | 0.735 → 0.730 | 276/672 → 271/660 | 15 → 15 |
| simple-markdown | 0.636 → 0.633 | 5 → 5 | 17 → 17 | 0.461 → 0.456 | 51/672 → 45/660 | 19 → 19 |
| nano-markdown | 0.628 → 0.623 | 18 → 18 | 18 → 18 | 0.586 → 0.575 | 141/672 → 137/660 | 17 → 17 |
| snarkdown | 0.620 → 0.618 | 6 → 6 | 19 → 19 | 0.503 → 0.493 | 24/672 → 24/660 | 18 → 18 |

"Before" ranks are the README's old row positions. "After" ranks use shared ranks for ties at three decimals (see [Ranking](#ranking)).

The API set changed little: no structural count moved, and no mean moved by more than 0.011. The spec set changed its winner, from remark-rehype to comrak.

Step by step, spec structural counts for some renderers:

| Renderer | Before | + trailing whitespace | + example selection | + whitespace rules |
| - | - | - | - | - |
| comrak | 648/672 | 661/672 | 660/660 | 660/660 |
| cmark-gfm | 638/672 | 651/672 | 649/660 | 649/660 |
| remark-rehype | 654/672 | 654/672 | 649/660 | 649/660 |
| micromark | 650/672 | 650/672 | 646/660 | 646/660 |
| marked | 628/672 | 641/672 | 633/660 | 627/660 |
| showdown | 385/672 | 385/672 | 382/660 | 376/660 |

## Trailing whitespace

**Decision:** `compare()` removes trailing ASCII whitespace (`[ \t\n\f\r]`) from both inputs before parsing. It does not use `trimEnd()`, which also removes U+00A0, U+3000, and U+FEFF, which are visible text in HTML. The removal is a loop: `/[ \t\n\f\r]+$/` is quadratic on a long whitespace run that is not at the end (100,000 spaces before a letter took 6 s in Node 26).

Most engines end their output with `\n`, and the spec's reference HTML does not. Before this change, 670 of comrak's 672 spec outputs ended in `\n`, as did 670 of cmark-gfm's, 640 of marked's, 62 of micromark's, and none of remark-rehype's.

The newline is not always insignificant to the HTML parser. When the input ends inside an unclosed inline element, the parser reconstructs that element for the trailing text node. The tokens of `<p><a href="x"></p>` are `<p <a @a.href=x a> p>`, and with `\n` appended they gain a second `<a @a.href=x a>`. So the spec's own HTML for 13 examples, such as #632, plus `\n` did not structurally match itself: 156, 354, 485, 486, 503, 632, 633, 634, 635, 649, 650, 662, and 663. Every engine that ends with `\n` lost those 13 examples; trimming gives each of them exactly 13 more structural matches (comrak 648 to 661, cmark-gfm 638 to 651, marked 628 to 641). After the change, the reference HTML plus `\n` matches itself for all 660 kept examples. The test `a trailing newline after an unclosed inline element is ignored` in [tests/specs/compare.ts](../../tests/specs/compare.ts) locks this.

## Spec example selection

**Decision:** follow the selection rules of upstream's test runner, and leave out examples whose expected HTML assumes that other extensions are off.

[`scripts/fetch-gfm-spec.ts`](../../scripts/fetch-gfm-spec.ts) downloads `test/spec.txt` pinned to tag `0.29.0.gfm.13`. On Sat Nov 28 2026 the tag and `master` were byte-identical (SHA-1 `1e3e01973e99752d01e0d9236f76f9447bbf77c0` for both).

Upstream's runner, [`test/spec_tests.py` at 0.29.0.gfm.13](https://github.com/github/cmark-gfm/blob/0.29.0.gfm.13/test/spec_tests.py):

- reads the extensions from the fence info string: `extensions = l[32 + len(" example"):].split()` ([line 102](https://github.com/github/cmark-gfm/blob/0.29.0.gfm.13/test/spec_tests.py#L102));
- skips disabled examples: `if 'disabled' not in extensions:` ([line 107](https://github.com/github/cmark-gfm/blob/0.29.0.gfm.13/test/spec_tests.py#L107));
- renders each example with only those extensions: `converter(test['markdown'], test['extensions'])` ([line 44](https://github.com/github/cmark-gfm/blob/0.29.0.gfm.13/test/spec_tests.py#L44)). An untagged example runs with no extensions. [`test/cmark.py`](https://github.com/github/cmark-gfm/blob/0.29.0.gfm.13/test/cmark.py) adds only the unsafe option, `--unsafe` for the program ([line 81](https://github.com/github/cmark-gfm/blob/0.29.0.gfm.13/test/cmark.py#L81)) and `1 << 17 == CMARK_OPT_UNSAFE` for the library ([line 60](https://github.com/github/cmark-gfm/blob/0.29.0.gfm.13/test/cmark.py#L60)).

This project renders every example with all extensions on. So the fetch script renders each example's Markdown with the `cmark-gfm` npm package twice: once with only the example's own extensions, and once with all five extensions the [adapter](../../lib/renderers/adapters/cmark-gfm.ts) enables, with the adapter's other options. The engine is the same on both sides, so a difference comes only from the extensions. An example is left out when the two outputs differ. The script keeps upstream's example numbers and records each left-out example in `corpus/spec.json` under `excluded`.

The 12 left-out examples:

| Examples | Section | Reason | Extension that changes the output |
| - | - | - | - |
| 279, 280 | Task list items (extension) | `disabled` | |
| 140, 141, 142, 145, 147 | HTML blocks | extension-dependent | `tagfilter` escapes `<script>` and `<style>` |
| 610, 614, 616, 619, 620 | Autolinks | extension-dependent | `autolink` links bare URLs and emails |

Two checks on the method:

- The adapter's `footnotes: true`, which upstream does not set, changes the output of none of the 660 kept examples.
- The npm package bundles the C engine at `0.29.0.gfm.0` (`CMARK_GFM_VERSION_STRING` in its `vendor/cmark/cmark-gfm_version.h`), older than the spec's tag. Its output with all extensions differs from the reference for 11 kept examples: the 9 emphasis examples in [CommonMark 0.29 emphasis rules](#commonmark-029-emphasis-examples), plus 644 and 645 (HTML comments). Those 11 differ under both extension sets alike, so the version gap does not affect the selection.

Effect: the spec section "Task list items (extension)" has no examples left, so the README has no task-list column. comrak's `tasklist_classes` no longer lowers its spec score (see [adapter-options.md](./adapter-options.md)).

## Whitespace rules

**Decision:** outside `<pre>`, collapse only ASCII whitespace (`[ \t\n\f\r]`). Inside `<pre>`, compare text exactly, except that non-empty content ending without `\n` gets one.

Before, `collapseWhitespace` used `\s` everywhere. `\s` also matches U+00A0 (`&nbsp;`) and U+3000, which render as spaces that do not collapse. And inside `<pre>`, collapsing hid lost indentation and tabs turned into spaces. Examples that scored as structural matches before:

- showdown spec #1: `foo\tbaz\t\tbim` became `foo baz     bim`.
- marked spec #103: `aaa\n aaa\naaa` became `aaa\n aaa\n  aaa`.
- hoedown spec #102: `aaa\naaa\naaa` became `aaa\n  aaa\naaa`.

Inside `<pre>`, each token is a word with the exact whitespace before it, such as `#\n  b`. That whitespace is carried across element boundaries: a whitespace-only text node produces no token, and its whitespace goes to the next word, even after a tag. Whitespace still waiting at `</pre>` becomes one trailing token. So highlighted code such as `<span>const</span> <span>x</span>` gives the same text tokens, `#const # x`, as plain `const x`. The test `<pre> whitespace is carried across element boundaries` locks this.

Two alternatives were measured on `commonmark/fenced-code-lang`, a highlighted JavaScript block that no engine highlights the way GitHub does, so similarity there is mostly text overlap. The output is the same in every column:

| Tokens inside `<pre>` | comrak | marked-github |
| - | - | - |
| Before: collapsed; whitespace between nodes became a `#␣` token, whitespace inside a text node only separated words | 0.147 | 0.483 |
| Separate exact whitespace tokens | 0.247 | not measured |
| Whitespace attached per text node | 0.114 | 0.432 |
| Whitespace attached across nodes (chosen) | 0.182 | 0.463 |

- Separate whitespace tokens add a matched token for every space, so partly matching code scores higher for spaces alone.
- Attaching whitespace inside each text node made the tokens depend on where a highlighter splits nodes: GitHub's `<span>const</span> <span>x</span>` gave `#const`, `# `, `#x`, so `x` stopped matching plain `const x`.
- Carrying whitespace across nodes removes that dependence. marked-github stays below its old 0.483 because the old score counted the spaces between its highlight spans as separate matched tokens. Its remaining difference is real: marked-github writes `(x);` as one text node, where GitHub splits it into `(`, `x`, `)`, `;`.

Across the corpus, this round (carrying whitespace across nodes, and the ASCII-only trim above) raised API means by at most 0.002 (comrak 0.890 to 0.891, remark-rehype 0.866 to 0.867) and changed no structural count. On the spec set it changed only marked-github's mean (0.981 to 0.982).

Only the final newline is normalized, because browsers do not render it. Heights of `<pre>` elements in headless Chrome, 16px monospace font (19px per line): `a` 19, `a\n` 19, `a\n\n` 38, `a\n\n\n` 57, empty 0, `\n` 19. The line count is the number of `\n`, plus one when non-empty content does not end with `\n`. Ending non-empty content with `\n` keeps that count, so `a` matches `a\n`, and an empty block does not match `\n`. Without this rule, pulldown-cmark, which writes `bar</code>` where the reference writes `bar\n</code>`, lost 36 spec structural matches for a difference that does not render.

Effect: 31 spec structural matches were lost across 7 renderers: marked-github 5, marked 6, showdown 6, hoedown 5, markdown 2, simple-markdown 6, and nano-markdown 1. All of them are visible differences except example #82 for showdown, hoedown, and markdown, and example #118 for marked and marked-github (see Known limits).

**Known limits:** two kinds of `<pre>` whitespace do not render but still count. The normalization is not extended to them, because each affects one example.

- **#82, trailing spaces on a line.** The reference is `chunk1\n  \n  chunk2\n`. showdown, hoedown, and markdown write `chunk1\n\n  chunk2`, which renders the same, and fail only because of the two spaces on the blank line.
- **#118, a newline before a block inside `<pre>`.** The reference has `**Hello**,\n<p><em>world</em>.\n</pre></p>` inside a table cell. marked and marked-github write `**Hello**,<p>` without the `\n`. In headless Chrome (16px monospace, Sat Nov 28 2026) both render the same: the `<pre>` is 54px high, the `<p>` and `<em>` boxes have the same positions and sizes, and the cell is 92px high. Only `innerText` differs, by one `\n`.

## Metric

**Decision:** similarity is `2 * LCS / (n + m)` over the two token streams, where n and m are the token counts. Structural means the token streams are equal.

The README called this Sørensen-Dice. Dice is a set (or multiset) overlap and ignores order. This ratio uses the longest common subsequence, so it is order-sensitive. It is the formula of Python's [`difflib.SequenceMatcher.ratio()`](https://docs.python.org/3/library/difflib.html#difflib.SequenceMatcher.ratio), `2.0*M / T`, with M as an exact LCS length instead of difflib's matching blocks.

`compare()` returns only `{ similarity, structural }`. The per-token diff list, its categories (`tag`, `attribute`, `text`, `comment`), the backtrace, and the token counts were removed, because no caller read them. The report read only `similarity`, `exactMatch`, and `diffs.length === 0`.

The LCS length uses two rows of the shorter side after matching the common prefix and suffix: O(n * m) time, O(min(n, m)) memory. The old full table ran out of memory: comparing an 83 KB synthetic document (3,000 paragraphs) with a variant crashed with "JavaScript heap out of memory" at about 4 GB. The new code compared the same pair in 3.2 s with 127 MB resident memory.

## The Exact metric

**Decision:** drop the Exact column (byte-identical output).

It mostly measured trailing newlines. On the old spec set, comrak and cmark-gfm were byte-identical for 2 of 672 examples, but for 658 and 649 after `trimEnd()`. remark-rehype and showdown, which never end with `\n`, scored 544 and 265 either way. On the 114 API cases, comrak, cmark-gfm, and md4x were byte-identical for 0 cases, and for 42, 40, and 42 after `trimEnd()`, against 39 for micromark and 42 for remark-rehype. Structural already counts the differences that matter, without the newline.

## Aggregation

**Decision:** keep the per-case mean. Each case is one behavior, whatever its size.

A token-weighted mean (sum of `2 * LCS` over the sum of `n + m`) would reorder the API set. Measured after this change: remark-rehype moves from 6th to 3rd (0.8722) and cmark-gfm from 3rd to 6th (0.8654). On the spec set it moves remark-rehype from 2nd to 5th (0.9949). The weighted mean favors renderers that do well on long cases, so one long case could outweigh many short ones.

## Ranking

**Decision:** rows whose mean is equal at the displayed precision (three decimals) share a rank, with competition ranking (1, 2, 2, 4). The per-category and per-extension tables show each column's case count as `(n=…)`.

One case moving from 0 to 1 similarity changes a mean by 1 / cases: 0.0088 for the 114 API cases, 0.0015 for the 660 spec examples. A smaller lead is not a clear win. `computeAccuracy()` returns the renderers within that margin of the top as `summary.apiLeaders` and `summary.specLeaders`, and the README names them when there is more than one. Today both leads are larger than one case: marked-github leads comrak by 0.011 on the API set, and comrak leads remark-rehype by 0.004 on the spec set.

## Diffs

**Decision:** [`scripts/diff-renderers.ts`](../../scripts/diff-renderers.ts) writes a case to `results/diffs/<renderer>.diff` exactly when `compare(...).structural` is false, so the tables and the diffs count the same cases. Its pretty-printer is for display only. A render error scores as empty output in both the report and the diffs.

At the time of this change the diff files did not change: the old pretty-printer comparison and `structural` agreed on all 114 API cases for all 19 renderers. A difference that only `compare()` sees, such as whitespace inside `<pre>`, can now produce a diff section whose pretty-printed sides look equal.

## CommonMark 0.29 emphasis examples

**Decision:** keep the 9 emphasis examples 398, 426, 434, 435, 436, 473, 474, 475, and 477. Their expected HTML is GitHub's current behavior.

In these examples, cmark-gfm collapses nested strong emphasis into one element. A live `POST /markdown` request (`mode: gfm`) on Sat Nov 28 2026 returned exactly the spec's expected HTML for all 9. Examples:

| Example | Markdown | GitHub and the spec | cmark-gfm npm package |
| - | - | - | - |
| 473 | `****foo****` | `<p><strong>foo</strong></p>` | `<p><strong><strong>foo</strong></strong></p>` |
| 477 | `_____foo_____` | `<p><em><strong>foo</strong></em></p>` | `<p><em><strong><strong>foo</strong></strong></em></p>` |
| 398 | `__foo, __bar__, baz__` | `<p><strong>foo, bar, baz</strong></p>` | `<p><strong>foo, <strong>bar</strong>, baz</strong></p>` |

- **comrak matches all 9.** Its adapter sets `gfm_quirks`, which copies this cmark-gfm output quirk ([lib.rs](../../lib/renderers/adapters/comrak/src/lib.rs), and [adapter-options.md](./adapter-options.md)).
- **Every other renderer matches none of the 9.** This includes the `cmark-gfm` npm package, whose bundled engine is `0.29.0.gfm.0`. It writes the nested form for all 9, as in the table above (checked again on Sat Nov 28 2026 with the adapter's options).
- [CommonMark spec 0.31.2](https://github.com/commonmark/commonmark-spec/blob/0.31.2/spec.txt) expects different HTML for the same 9 inputs, which explains why engines that follow newer CommonMark miss them.

These 9 examples are where comrak pulls ahead on the spec set. Without them, comrak (1.0000) would lead remark-rehype (0.9991) by 0.0009, less than one example's worth (0.0015 of 651). The lead is earned: on these inputs comrak writes what GitHub writes.

## When to re-evaluate

- cmark-gfm tags a spec newer than `0.29.0.gfm.13`, or `master` stops matching the tag. Refetch, and compare the excluded list.
- The `cmark-gfm` adapter enables a different set of extensions. The selection depends on that set.
- A renderer's spec score changes because of a whitespace-only line or another invisible `<pre>` difference. That would justify normalizing trailing spaces at line ends inside `<pre>`.
- GitHub's output for the 9 emphasis examples changes, for example to the nested form. Then they no longer measure agreement with GitHub, and should be dropped or moved to the API set.
- A report starts to need per-token diffs or categories. Add them back as a separate function, not in `compare()`.
