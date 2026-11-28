# md4x evaluation

Evaluated at md4x 0.0.30 (published Sun Sep 13 2026) on Sat Nov 28 2026, with Node.js 26.13.0 on macOS arm64. Added as its own renderer in [#6](https://github.com/privatenumber/gfm-renderer-comparison/issues/6).

## Adapter configuration

[`adapters/md4x.ts`](../../lib/renderers/adapters/md4x.ts) calls `renderToHtml(markdown)` with no options.

- **No parser flags exist.** The README says "The markdown dialect is fixed: no entry point takes parser flags" ([README at v0.0.30](https://github.com/unjs/md4x/blob/v0.0.30/README.md?plain=1#L424)). Tables, strikethrough, task lists, and URL, `www.`, and email autolinks are always on. Raw HTML passes through, and soft line breaks stay soft. There is no tagfilter ([unjs/md4x#25](https://github.com/unjs/md4x/issues/25)).
- **`headingIds` stays off.** GitHub's `/markdown` API adds no heading ids. Turning `headingIds` on lowers md4x's mean similarity on the 112-case API corpus from 0.857 to 0.853.
- **The import is `md4x/napi`, not `md4x`.** Under Node.js both resolve to `lib/napi.mjs`, the prebuilt N-API addon (the `node` condition of the `.` export). The root entry's types (`lib/types.d.mts`) declare only shared types, not `renderToHtml`, so `tsc` rejects `import { renderToHtml } from 'md4x'`. `lib/napi.d.mts` declares the functions.
- **The renderer is native, not WASM.** In the speed table, md4x runs as an N-API addon, and md4w runs as WASM.

## Why md4w's results do not carry over

md4w (0.2.7) vendors md4c unmodified at [`481fbfb`](https://github.com/mity/md4c/commit/481fbfbdf72daab2912380d62bb5f2187d438408) and writes HTML with its own Zig renderer ([build.zig at 1ae005b](https://github.com/ije/md4w/blob/1ae005b08cfe9286ba22752b52ea244d91101f3a/build.zig#L16)). md4x forked from the same md4c commit ([upstream-sync.md at v0.0.30](https://github.com/unjs/md4x/blob/v0.0.30/.agents/upstream-sync.md?plain=1#L18)), then rewrote the parser and renderers in Zig and patched them.

On the 112-case API corpus, md4x's mean similarity is 0.023 higher than md4w's (0.857 against 0.834). The two scores differ on 19 cases, measured per case with `compare()` on Sat Nov 28 2026. Each item below gives that source's share of the 0.023 gap:

- **md4w's heading anchors, +0.019 for md4x (6 cases):** md4w's renderer adds an `<a class="anchor">` to every heading, and it has no option to turn that off. This is most of md4x's lead.
- **Alerts and footnotes, +0.010 for md4x (7 cases):** md4w does not support them. md4x does, in a shape that differs from GitHub's but still scores closer.
- **The md4w adapter's flags, +0.002 for md4x (1 case, `gfm/autolink-email`):** [`adapters/md4w.ts`](../../lib/renderers/adapters/md4w.ts) did not set `PERMISSIVE_EMAIL_AUTO_LINKS` at the time, so md4w did not link email addresses. The adapter now sets it (see [adapter-options.md](../gfm-renderer-comparison/adapter-options.md)), which removes this part of the gap.
- **Math, −0.003 for md4x (2 cases):** md4x writes `<x-equation>`, which scores lower than md4w's plain text.
- **Parser changes in md4x, −0.004 for md4x (the first 2 rows of the table below), and 1 untraced case, −0.001** (`gfm/autolink-trailing-punctuation`).

The traced parser and renderer differences. The third row does not change the score, because each renderer differs from GitHub on one link of the three:

| Corpus case | GitHub | md4w 0.2.7 | md4x 0.0.30 | Cause |
| - | - | - | - | - |
| `edge/list-item-only-reference-definition` | empty item, then a code block | matches GitHub | the link inside the item | md4x regression in 0.0.30; 0.0.29 matches GitHub (both versions run locally). Commit `55c324b` added [`md_top_block_is_empty_li`](https://github.com/unjs/md4x/blob/v0.0.30/src/parser/blocks.zig#L1302), which no longer recognizes the empty item after its reference definition is removed. |
| `gfm/table-escaped-pipe-in-code-and-link` | drops the backslash in the code span | keeps the backslash | matches GitHub | md4x commit `c1d6c52` (v0.0.28) unescapes `\|` in table-cell code spans ([inlines.zig at v0.0.30](https://github.com/unjs/md4x/blob/v0.0.30/src/parser/inlines.zig#L2593)). |
| `edge/entity-in-link-destination` | `a#b`, `caf%C3%A9.pdf`, `a?q=&` | `a#b`, `café.pdf`, `a?q=&` | `a#b`, `caf%C3%A9.pdf`, `a?q=&amp;` | md4w's renderer writes entity text in `href` unescaped ([md4w.zig at 1ae005b](https://github.com/ije/md4w/blob/1ae005b08cfe9286ba22752b52ea244d91101f3a/src/md4w.zig#L122-L133)), so `&amp;` reaches the attribute and decodes to `&`. md4x escapes it, like commonmark.js. |

The md4x regression on the first row moves md4x toward the CommonMark reading. commonmark.js and markdown-it give the same output, and upstream md4c changed to it in [`205b7f7`](https://github.com/mity/md4c/commit/205b7f758a096dd5492bb37a15af6d4229be626f). See [corpus.md](../gfm-renderer-comparison/corpus.md#github-is-the-target-even-where-it-differs-from-the-spec).

## Known accuracy costs

These behaviors are part of md4x's dialect, and the adapter cannot turn them off:

- **Math:** md4x writes `<x-equation>`, and GitHub writes `<math-renderer>` (`github/math-block`, `github/math-inline`).
- **Alerts:** md4x writes a `<blockquote class="alert ...">` and accepts any `[!label]`. GitHub writes a `<div class="markdown-alert">` for its five labels only.
- **Footnotes:** md4x uses `fn-1` ids and a `<section class="footnotes">`, which differ from GitHub's shape.
- **Extra syntax:** `==mark==`, MDC `::block` and `:inline{}`, and `{{ expr }}` are parsed. A corpus case that uses them as plain text would diverge.
- **Autolink trailing punctuation:** in `gfm/autolink-trailing-punctuation`, md4x keeps the `.` after `https://example.com/path?a=1&b=2`. The cause was not traced.

## Speed claims

The md4x README claims md4x N-API is 2.36x faster than md4w, measured with Bun on an x64 CPU. This project's own mitata run does not reproduce that. In two `pnpm report` runs on Node.js 26.13.0 and an Apple M2 Max, md4x took 0.072 ms per corpus render, and md4w took 0.066 ms, so md4x was about 9% slower.

## When to re-evaluate

- md4x merges its pending md4c sync ([unjs/md4x#30](https://github.com/unjs/md4x/pull/30)), or any release changes parsing. The version is `0.0.x`, and 0.0.30 already changed parsing.
- md4x adds parser options, such as a way to turn off its extensions.
