# URL attribute comparison

[`compare()`](../../lib/compare.ts) compares URL attributes such as `href` and `src` as literal strings after HTML entity decoding. Two URLs that a browser resolves to the same address but writes differently, such as `caf%C3%A9.pdf` and `café.pdf`, count as an attribute difference. This note records why the comparison does not normalize URLs.

## Decision

Keep the literal comparison. Do not normalize URLs before the comparison, and do not add a separate difference category for URL serialization.

The case that raised the question is [`edge/entity-in-link-destination`](../../corpus/edge/entity-in-link-destination.md) ([#5](https://github.com/privatenumber/gfm-renderer-comparison/issues/5)). For `[b](caf&eacute;.pdf)`, GitHub writes `href="caf%C3%A9.pdf"`. Several renderers, including marked and md4w, write `href="caf&eacute;.pdf"`, which decodes to `café.pdf`.

## Why not normalize before the diff

- **The CommonMark spec allows both forms, so neither renderer is wrong.** [spec.txt at 0.31.2, lines 7721-7729](https://github.com/commonmark/commonmark-spec/blob/0.31.2/spec.txt#L7721-L7729): "These may be optionally URL-escaped when written as HTML, but this spec does not enforce any particular policy for rendering URLs in HTML or other formats." But this project measures agreement with GitHub's output, not spec conformance. GitHub's choice of encoding is part of that output.
- **The reference test suites compare bytes.** These all compare without URL normalization, read at their tags on Sat Nov 28 2026:
  - cmark-gfm runs `spec_tests.py` with `--no-normalize` ([test/CMakeLists.txt at 0.29.0.gfm.13, line 60](https://github.com/github/cmark-gfm/blob/0.29.0.gfm.13/test/CMakeLists.txt#L60)).
  - commonmark.js compares `actual === expected` ([test/test.js at 0.31.2](https://github.com/commonmark/commonmark.js/blob/0.31.2/test/test.js#L84-L88)).
  - markdown-it ([test/commonmark.mjs at 14.1.0](https://github.com/markdown-it/markdown-it/blob/14.1.0/test/commonmark.mjs#L7-L20)), micromark ([test/commonmark.js at 4.0.2](https://github.com/micromark/micromark/blob/4.0.2/test/commonmark.js#L34)), and comrak ([script/cibuild at v0.54.0](https://github.com/kivikakk/comrak/blob/v0.54.0/script/cibuild#L20-L23)) compare exact output too.
- **The one harness that tried URL normalization was lossy, and the code never runs.** commonmark-spec's [`test/normalize.py` at 0.31.2, lines 61-69](https://github.com/commonmark/commonmark-spec/blob/0.31.2/test/normalize.py#L61-L69) intends `quote(unquote(v), safe='/')` for `href` and `src`. The condition tests the value (`v in ['href','src']`) instead of the attribute name, so the branch only runs when a value is literally `href` or `src`.
  - Even when that branch runs, decoding and then re-encoding treats real differences as equal: `a/b` and `a%2Fb`, `a#b` and `a%23b`, and `a%25b` and `a%b`. In a browser, each pair is a different URL.
- **Normalizing would hide differences that the motivating users care about.** Link checkers and file-move tools read `href` strings from the output without resolving them.

## Why not add a URL-serialization category

A correct equality test exists. The [WHATWG URL Standard, section 4.6](https://url.spec.whatwg.org/#url-equivalence) defines URL equivalence as equal serializations after parsing. `new URL('café.pdf', base).href` and `new URL('caf%C3%A9.pdf', base).href` are equal, and `%2F`/`/` stay different. A category assigned after the diff would keep every metric unchanged and only label the difference.

The category is not added because nothing would read it:

- **No reader of categories.** `compare()` used to tag each differing token as `tag`, `attribute`, `text`, or `comment`, but no report read those tags, so they were removed ([scoring.md](./scoring.md#metric)). `compare()` now returns only `similarity` and `structural`, and [`scripts/diff-renderers.ts`](../../scripts/diff-renderers.ts) writes its own line diffs.
- **Too few cases to label.** A measurement on Sat Nov 28 2026, taken before `edge/entity-in-link-destination` was added, found no URL-serialization-only difference in the 108 GitHub API cases, and 0 to 5 per renderer in the 672 GFM spec examples. That case adds one such difference for each renderer that writes `café.pdf`. The largest effect on mean similarity was 0.0014. The method: pair a removed and an added `href` or `src` token, then compare their WHATWG serializations against a fixed base.
- **Runtime-dependent results.** The label would depend on the runtime's URL implementation. A new Node.js version could change the results without a code change.

## When to re-evaluate

- A report starts to need difference categories, such as a per-category breakdown of differences. That needs a token diff beside `compare()` first.
- URL-serialization-only differences become common in the GitHub API corpus, so that they move a ranking.
