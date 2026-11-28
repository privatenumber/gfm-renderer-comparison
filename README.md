# GFM renderer comparison

<!--mdeval
import { code } from 'md-pen';

import { renderers } from './lib/renderers/index.ts';
import { computeAccuracy } from './lib/report/accuracy.ts';
import { computeSpeed, tiePercent } from './lib/report/speed.ts';
import { buildRendererTable, linkRenderer } from './lib/report/renderers.ts';

const accuracy = await computeAccuracy();
const speed = await computeSpeed();
const rendererTable = buildRendererTable();

// Reference-grade engines: the cluster that shares ranks 1-2 on the GFM-spec
// table. Hand-written, unlike accuracy.summary.specLeaders (only the renderers
// within one example's worth of the top), so recheck it when the spec table changes.
const referenceEngines = '`comrak`, `remark-rehype`, `markdown-rs`, `micromark`, and `cmark-gfm`';

// A lead smaller than one case's worth (1 / cases) is not a clear win, so name
// the renderers inside that margin instead of crowning the top row alone.
const leadNote = leaders => (leaders.length > 1
	? `, ahead of ${leaders.slice(1).map(name => code(name)).join(', ')} by less than one case's worth`
	: '');

// Renderers within tiePercent of the fastest (or slowest) mean are within
// run-to-run noise of each other, so they are listed together.
const formatList = (names: string[]) => new Intl.ListFormat('en', { type: 'conjunction' }).format(names);
const listTied = (names: string[], format: (name: string) => string) => (
	formatList(names.map(format))
	+ (names.length > 1 ? ` (within ${tiePercent}% of each other)` : '')
);
const fastestLabel = listTied(speed.summary.fastest, linkRenderer);
const slowestLabel = listTied(speed.summary.slowest, code);
const fastestFive = formatList(speed.summary.ranking.slice(0, 5).map(name => code(name)));
-->

Compares JavaScript GFM renderers against **GitHub's own markdown rendering** for accuracy and speed. There's no maintained drop-in "render like GitHub" package, so this benchmarks the field (pure-JS parsers, WASM/native engines, and a composed pipeline) against two ground-truth sets.

**TL;DR**

- **Closest to GitHub's output:** <!--mdeval linkRenderer(accuracy.summary.apiWinner)-->[`marked-github`](https://github.com/markedjs/marked)<!--/mdeval--> (mean similarity <!--mdeval accuracy.summary.apiWinnerSimilarity-->0.902<!--/mdeval-->, structural <!--mdeval accuracy.summary.apiWinnerStructural-->50.0%<!--/mdeval--><!--mdeval leadNote(accuracy.summary.apiLeaders)--><!--/mdeval-->). A composed pipeline, not a single engine.
- **Most accurate raw engine** (vs the GFM spec): <!--mdeval linkRenderer(accuracy.summary.specWinner)-->[`comrak`](https://github.com/kivikakk/comrak)<!--/mdeval--> (mean similarity <!--mdeval accuracy.summary.specWinnerSimilarity-->1.000<!--/mdeval--><!--mdeval leadNote(accuracy.summary.specLeaders)--><!--/mdeval-->).
- **Fastest:** <!--mdeval fastestLabel-->[`pulldown-cmark`](https://github.com/raphlinus/pulldown-cmark) and [`hoedown`](https://github.com/hoedown/node-hoedown) (within 5% of each other)<!--/mdeval-->.
- **Best all-rounder:** <!--mdeval linkRenderer('comrak')-->[`comrak`](https://github.com/kivikakk/comrak)<!--/mdeval-->, the closest single engine to GitHub's output, with reference-grade accuracy on the GFM spec at native Rust speed.

**Renderers** (<!--mdeval renderers.length-->19<!--/mdeval-->), ordered by most recent commit so the least-maintained sink to the bottom:

<!--mdeval block(rendererTable)-->
| Renderer | Version | Published | Last commit |
| - | - | - | - |
| [`marked`](https://github.com/markedjs/marked) | [`18.0.4`](https://www.npmjs.com/package/marked/v/18.0.4) | 2026-05-19 | [2026-11-27](https://github.com/markedjs/marked/commit/fe0d3496e940442f7df964e28030034512cb050f) |
| [`marked-github`](https://github.com/markedjs/marked) | [`marked@18.0.4`](https://www.npmjs.com/package/marked/v/18.0.4) | 2026-05-19 | [2026-11-27](https://github.com/markedjs/marked/commit/fe0d3496e940442f7df964e28030034512cb050f) |
| [`pulldown-cmark`](https://github.com/raphlinus/pulldown-cmark) | [`0.13.4`](https://crates.io/crates/pulldown-cmark/0.13.4) | 2026-05-20 | [2026-11-26](https://github.com/pulldown-cmark/pulldown-cmark/commit/8c29cfd259168a82af5fe741319079ed07b103de) |
| [`comrak`](https://github.com/kivikakk/comrak) | [`0.52.0`](https://crates.io/crates/comrak/0.52.0) | 2026-04-04 | [2026-11-26](https://github.com/kivikakk/comrak/commit/a504acedef0dd89bd9bbf88bc66f4fcbaba9bba2) |
| [`commonmark`](https://github.com/commonmark/commonmark.js) | [`0.31.2`](https://www.npmjs.com/package/commonmark/v/0.31.2) | 2024-09-19 | [2026-11-26](https://github.com/commonmark/commonmark.js/commit/90bbcf92e81aa36eaa43f947a0bec19552dd0a14) |
| [`simple-markdown`](https://github.com/Khan/perseus/tree/HEAD/packages/simple-markdown) | [`@khanacademy/simple-markdown@2.2.3`](https://www.npmjs.com/package/@khanacademy/simple-markdown/v/2.2.3) | 2026-05-07 | [2026-11-24](https://github.com/Khan/perseus/commit/70d61f9edd5780ce15b2045db726e6d176b02032) |
| [`markdown-it`](https://github.com/markdown-it/markdown-it) | [`14.2.0`](https://www.npmjs.com/package/markdown-it/v/14.2.0) | 2026-05-23 | [2026-10-16](https://github.com/markdown-it/markdown-it/commit/a8c00d474ec9b304fad9b71c16d6fa8b4909279e) |
| [`micromark`](https://github.com/micromark/micromark) | [`4.0.2`](https://www.npmjs.com/package/micromark/v/4.0.2) | 2025-02-27 | [2026-09-26](https://github.com/micromark/micromark/commit/6577c200155e9c6b85a42b26d298f8affc348f2f) |
| [`md4x`](https://github.com/unjs/md4x) | [`0.0.30`](https://www.npmjs.com/package/md4x/v/0.0.30) | 2026-09-13 | [2026-09-13](https://github.com/unjs/md4x/commit/adc9733320f3e994261c8851dedefb76dabed74d) |
| [`showdown`](https://github.com/showdownjs/showdown) | [`2.1.0`](https://www.npmjs.com/package/showdown/v/2.1.0) | 2022-04-21 | [2026-08-19](https://github.com/showdownjs/showdown/commit/d1a8d16344b855ea2f37677ee8a9e0cc2c597ea4) |
| [`md4w`](https://github.com/ije/md4w) | [`0.2.7`](https://www.npmjs.com/package/md4w/v/0.2.7) | 2025-05-28 | [2025-05-28](https://github.com/ije/md4w/commit/1ae005b08cfe9286ba22752b52ea244d91101f3a) |
| [`markdown-rs`](https://github.com/wooorm/markdown-rs) | [`markdown@1.0.0`](https://crates.io/crates/markdown/1.0.0) | 2025-04-23 | [2025-04-23](https://github.com/wooorm/markdown-rs/commit/1506572f9b406431402928f3a8b3df0b4ae2d8f5) |
| [`remark-rehype`](https://github.com/remarkjs/remark-gfm) | [`remark-gfm@4.0.1`](https://www.npmjs.com/package/remark-gfm/v/4.0.1) | 2025-02-10 | [2025-02-10](https://github.com/remarkjs/remark-gfm/commit/109972e8a773bf5dac1d6d2da0776557f36971aa) |
| [`nano-markdown`](https://github.com/Holixus/nano-markdown) | [`1.2.2`](https://www.npmjs.com/package/nano-markdown/v/1.2.2) | 2023-03-07 | [2023-03-07](https://github.com/Holixus/nano-markdown/commit/29995759dbc164f1757fbdeadd718ab137ac2a72) |
| [`cmark-gfm`](https://github.com/BinaryMuse/node-cmark-gfm) | [`0.9.0`](https://www.npmjs.com/package/cmark-gfm/v/0.9.0) | 2021-04-21 | [2022-06-27](https://github.com/BinaryMuse/node-cmark-gfm/commit/6e2300fb7b7a2e2d47251381e1078440d435859d) |
| [`snarkdown`](https://github.com/developit/snarkdown) | [`2.0.0`](https://www.npmjs.com/package/snarkdown/v/2.0.0) | 2020-08-31 | [2022-01-10](https://github.com/developit/snarkdown/commit/7619436b10a3e31e6779bf1209da4762409b86be) |
| [`micro-down`](https://github.com/commit-intl/micro-down) | [`1.6.2`](https://www.npmjs.com/package/micro-down/v/1.6.2) | 2021-05-25 | [2021-05-25](https://github.com/commit-intl/micro-down/commit/5fef893b27a4ca902a34741827676bcdcb1775be) |
| [`markdown`](https://github.com/evilstreak/markdown-js) | [`0.5.0`](https://www.npmjs.com/package/markdown/v/0.5.0) | 2013-07-26 | [2019-03-05](https://github.com/evilstreak/markdown-js/commit/14344a8f0eb1ca5d6ff99eb3fa54c1fd821bf484) |
| [`hoedown`](https://github.com/hoedown/node-hoedown) | [`0.4.1`](https://www.npmjs.com/package/hoedown/v/0.4.1) | 2015-06-25 | [2015-06-25](https://github.com/hoedown/node-hoedown/commit/77bb83f7720cd55e340538dd5a566de98d47eadd) |
<!--/mdeval-->

## Methodology

Each renderer is configured in its most GitHub-like mode (all GFM extensions on, raw HTML passed through, no smartypants, soft line breaks), then run against two ground-truth sets:

1. **GitHub API**: `POST https://api.github.com/markdown` (`mode: gfm`, no repo context), cached beside each case as `corpus/<category>/<id>.html`. This is GitHub's comment rendering, including its sanitization and post-processing. Its parse differs from how GitHub renders repository files, such as a README, in two comment behaviors: soft line breaks become `<br>`, and `@mentions` become links. The renderers here keep soft breaks, so the few soft-break cases cost every renderer the same. See [how the API set was chosen](notes/gfm-renderer-comparison/ground-truth.md).
2. **[Official GFM spec](https://github.github.com/gfm/)**: <!--mdeval accuracy.specTotal-->660<!--/mdeval--> cmark-gfm reference examples from [`spec.txt` at `0.29.0.gfm.13`](https://github.com/github/cmark-gfm/blob/0.29.0.gfm.13/test/spec.txt) (`corpus/spec.json`), unsanitized and decoration-free. Upstream's test runner skips the <!--mdeval accuracy.specExcluded.disabled-->2<!--/mdeval--> examples tagged `disabled`, and runs each example with only the extensions its tag names. The renderers here run every example with all extensions on, so the <!--mdeval accuracy.specExcluded.extensionDependent-->10<!--/mdeval--> examples whose expected HTML needs the other extensions off are left out too. See [how the spec set is scored](notes/gfm-renderer-comparison/scoring.md).

Outputs are compared with no lossy pre-normalization: each is parsed to an HTML tree and flattened to a token stream (tags, attributes, words, comments), and the two streams are aligned by their [longest common subsequence](https://en.wikipedia.org/wiki/Longest_common_subsequence) (LCS). The comparison ignores only what does not change the rendered page: attribute order, boolean-attribute spelling, and whitespace that HTML collapses. Inside `<pre>`, whitespace renders as written, so it is compared exactly, except for a final newline that browsers do not show.

```mermaid
flowchart LR
    MD[Markdown case] --> REN[Renderer under test]
    REN --> OUT[Rendered HTML]
    OUT --> TOK["Parse to tree, flatten to tokens"]
    GT[Ground-truth HTML] --> TOK2["Parse to tree, flatten to tokens"]
    TOK --> DIFF[LCS token alignment]
    TOK2 --> DIFF
    DIFF --> MET["Metrics: mean similarity, structural"]
```

Two metrics summarize each renderer against a target:

- **Mean similarity**: for each case, 2 × LCS / (n + m), where n and m are the two token counts. This is an order-sensitive sequence ratio, the formula of Python's [`SequenceMatcher.ratio()`](https://docs.python.org/3/library/difflib.html#difflib.SequenceMatcher.ratio) with an exact LCS; 1.0 = identical token streams. The mean gives every case the same weight, whatever its size.
- **Structural**: % of cases whose token streams are identical.

Rows with the same mean similarity at the shown precision share a rank.

## Accuracy

### vs GitHub API (<!--mdeval accuracy.total-->114<!--/mdeval--> cases)

<!--mdeval block(accuracy.apiChart)-->
<a href="https://quickchart.io/chart?c=%7Btype%3A%27bar%27%2Cdata%3A%7Blabels%3A%5B%27marked-github%27%2C%27comrak%27%2C%27cmark-gfm%27%2C%27micromark%27%2C%27markdown-rs%27%2C%27remark-rehype%27%2C%27marked%27%2C%27md4x%27%2C%27markdown-it%27%2C%27pulldown-cmark%27%2C%27md4w%27%2C%27showdown%27%2C%27hoedown%27%2C%27commonmark%27%2C%27micro-down%27%2C%27markdown%27%2C%27simple-markdown%27%2C%27nano-markdown%27%2C%27snarkdown%27%5D%2Cdatasets%3A%5B%7Blabel%3A%27Mean+similarity%27%2Cdata%3A%5B0.902%2C0.891%2C0.87%2C0.868%2C0.867%2C0.867%2C0.857%2C0.857%2C0.852%2C0.842%2C0.837%2C0.8%2C0.797%2C0.762%2C0.694%2C0.643%2C0.633%2C0.623%2C0.618%5D%2CbackgroundColor%3A%5B%27hsla%28184%2C+74%25%2C+55%25%2C+0.7%29%27%2C%27hsla%28197%2C+72%25%2C+44%25%2C+0.7%29%27%2C%27hsla%2887%2C+73%25%2C+50%25%2C+0.7%29%27%2C%27hsla%28334%2C+73%25%2C+56%25%2C+0.7%29%27%2C%27hsla%28137%2C+81%25%2C+47%25%2C+0.7%29%27%2C%27hsla%28339%2C+76%25%2C+55%25%2C+0.7%29%27%2C%27hsla%28160%2C+72%25%2C+57%25%2C+0.7%29%27%2C%27hsla%28336%2C+78%25%2C+54%25%2C+0.7%29%27%2C%27hsla%28245%2C+74%25%2C+51%25%2C+0.7%29%27%2C%27hsla%28121%2C+69%25%2C+55%25%2C+0.7%29%27%2C%27hsla%28262%2C+78%25%2C+54%25%2C+0.7%29%27%2C%27hsla%28357%2C+73%25%2C+52%25%2C+0.7%29%27%2C%27hsla%2837%2C+81%25%2C+44%25%2C+0.7%29%27%2C%27hsla%28235%2C+70%25%2C+49%25%2C+0.7%29%27%2C%27hsla%28170%2C+72%25%2C+51%25%2C+0.7%29%27%2C%27hsla%284%2C+70%25%2C+44%25%2C+0.7%29%27%2C%27hsla%28192%2C+80%25%2C+46%25%2C+0.7%29%27%2C%27hsla%28332%2C+74%25%2C+54%25%2C+0.7%29%27%2C%27hsla%28209%2C+72%25%2C+51%25%2C+0.7%29%27%5D%2CborderColor%3A%5B%27hsla%28184%2C+74%25%2C+55%25%2C+1%29%27%2C%27hsla%28197%2C+72%25%2C+44%25%2C+1%29%27%2C%27hsla%2887%2C+73%25%2C+50%25%2C+1%29%27%2C%27hsla%28334%2C+73%25%2C+56%25%2C+1%29%27%2C%27hsla%28137%2C+81%25%2C+47%25%2C+1%29%27%2C%27hsla%28339%2C+76%25%2C+55%25%2C+1%29%27%2C%27hsla%28160%2C+72%25%2C+57%25%2C+1%29%27%2C%27hsla%28336%2C+78%25%2C+54%25%2C+1%29%27%2C%27hsla%28245%2C+74%25%2C+51%25%2C+1%29%27%2C%27hsla%28121%2C+69%25%2C+55%25%2C+1%29%27%2C%27hsla%28262%2C+78%25%2C+54%25%2C+1%29%27%2C%27hsla%28357%2C+73%25%2C+52%25%2C+1%29%27%2C%27hsla%2837%2C+81%25%2C+44%25%2C+1%29%27%2C%27hsla%28235%2C+70%25%2C+49%25%2C+1%29%27%2C%27hsla%28170%2C+72%25%2C+51%25%2C+1%29%27%2C%27hsla%284%2C+70%25%2C+44%25%2C+1%29%27%2C%27hsla%28192%2C+80%25%2C+46%25%2C+1%29%27%2C%27hsla%28332%2C+74%25%2C+54%25%2C+1%29%27%2C%27hsla%28209%2C+72%25%2C+51%25%2C+1%29%27%5D%2CborderWidth%3A1%7D%5D%7D%2Coptions%3A%7Bscales%3A%7Bx%3A%7Bticks%3A%7Bcolor%3A%27%2324292f%27%2CmaxRotation%3A45%2CminRotation%3A45%7D%2Cgrid%3A%7Bdisplay%3Afalse%7D%7D%2Cy%3A%7Bmin%3A0%2Cmax%3A1%2Cticks%3A%7Bcolor%3A%27%2324292f%27%2Cfont%3A%7Bsize%3A10%7D%7D%2Ctitle%3A%7Bdisplay%3Atrue%2Ctext%3A%27Mean+similarity%27%2Ccolor%3A%27%2324292f%27%2Cfont%3A%7Bsize%3A14%7D%7D%2Cgrid%3A%7Bcolor%3A%27%2324292f1a%27%7D%7D%7D%2Cplugins%3A%7Btitle%3A%7Bdisplay%3Atrue%2Ctext%3A%27Mean+similarity+to+the+GitHub+API%27%2Ccolor%3A%27%2324292f%27%2Cfont%3A%7Bsize%3A20%7D%7D%2Clegend%3A%7Bdisplay%3Afalse%7D%2Cdatalabels%3A%7Banchor%3A%27end%27%2Calign%3A%27top%27%2Cformatter%3A%28value++++++++%29+%3D%3E+value.toFixed%283%29%2Ccolor%3A%27%2324292f%27%2Cfont%3A%7Bsize%3A10%7D%7D%7D%7D%7D&w=900&h=400&ref=qc-js&bkg=transparent&f=svg&v=4#gh-light-mode-only"><img alt="Mean similarity to the GitHub API" src="https://quickchart.io/chart?c=%7Btype%3A%27bar%27%2Cdata%3A%7Blabels%3A%5B%27marked-github%27%2C%27comrak%27%2C%27cmark-gfm%27%2C%27micromark%27%2C%27markdown-rs%27%2C%27remark-rehype%27%2C%27marked%27%2C%27md4x%27%2C%27markdown-it%27%2C%27pulldown-cmark%27%2C%27md4w%27%2C%27showdown%27%2C%27hoedown%27%2C%27commonmark%27%2C%27micro-down%27%2C%27markdown%27%2C%27simple-markdown%27%2C%27nano-markdown%27%2C%27snarkdown%27%5D%2Cdatasets%3A%5B%7Blabel%3A%27Mean+similarity%27%2Cdata%3A%5B0.902%2C0.891%2C0.87%2C0.868%2C0.867%2C0.867%2C0.857%2C0.857%2C0.852%2C0.842%2C0.837%2C0.8%2C0.797%2C0.762%2C0.694%2C0.643%2C0.633%2C0.623%2C0.618%5D%2CbackgroundColor%3A%5B%27hsla%28184%2C+74%25%2C+55%25%2C+0.7%29%27%2C%27hsla%28197%2C+72%25%2C+44%25%2C+0.7%29%27%2C%27hsla%2887%2C+73%25%2C+50%25%2C+0.7%29%27%2C%27hsla%28334%2C+73%25%2C+56%25%2C+0.7%29%27%2C%27hsla%28137%2C+81%25%2C+47%25%2C+0.7%29%27%2C%27hsla%28339%2C+76%25%2C+55%25%2C+0.7%29%27%2C%27hsla%28160%2C+72%25%2C+57%25%2C+0.7%29%27%2C%27hsla%28336%2C+78%25%2C+54%25%2C+0.7%29%27%2C%27hsla%28245%2C+74%25%2C+51%25%2C+0.7%29%27%2C%27hsla%28121%2C+69%25%2C+55%25%2C+0.7%29%27%2C%27hsla%28262%2C+78%25%2C+54%25%2C+0.7%29%27%2C%27hsla%28357%2C+73%25%2C+52%25%2C+0.7%29%27%2C%27hsla%2837%2C+81%25%2C+44%25%2C+0.7%29%27%2C%27hsla%28235%2C+70%25%2C+49%25%2C+0.7%29%27%2C%27hsla%28170%2C+72%25%2C+51%25%2C+0.7%29%27%2C%27hsla%284%2C+70%25%2C+44%25%2C+0.7%29%27%2C%27hsla%28192%2C+80%25%2C+46%25%2C+0.7%29%27%2C%27hsla%28332%2C+74%25%2C+54%25%2C+0.7%29%27%2C%27hsla%28209%2C+72%25%2C+51%25%2C+0.7%29%27%5D%2CborderColor%3A%5B%27hsla%28184%2C+74%25%2C+55%25%2C+1%29%27%2C%27hsla%28197%2C+72%25%2C+44%25%2C+1%29%27%2C%27hsla%2887%2C+73%25%2C+50%25%2C+1%29%27%2C%27hsla%28334%2C+73%25%2C+56%25%2C+1%29%27%2C%27hsla%28137%2C+81%25%2C+47%25%2C+1%29%27%2C%27hsla%28339%2C+76%25%2C+55%25%2C+1%29%27%2C%27hsla%28160%2C+72%25%2C+57%25%2C+1%29%27%2C%27hsla%28336%2C+78%25%2C+54%25%2C+1%29%27%2C%27hsla%28245%2C+74%25%2C+51%25%2C+1%29%27%2C%27hsla%28121%2C+69%25%2C+55%25%2C+1%29%27%2C%27hsla%28262%2C+78%25%2C+54%25%2C+1%29%27%2C%27hsla%28357%2C+73%25%2C+52%25%2C+1%29%27%2C%27hsla%2837%2C+81%25%2C+44%25%2C+1%29%27%2C%27hsla%28235%2C+70%25%2C+49%25%2C+1%29%27%2C%27hsla%28170%2C+72%25%2C+51%25%2C+1%29%27%2C%27hsla%284%2C+70%25%2C+44%25%2C+1%29%27%2C%27hsla%28192%2C+80%25%2C+46%25%2C+1%29%27%2C%27hsla%28332%2C+74%25%2C+54%25%2C+1%29%27%2C%27hsla%28209%2C+72%25%2C+51%25%2C+1%29%27%5D%2CborderWidth%3A1%7D%5D%7D%2Coptions%3A%7Bscales%3A%7Bx%3A%7Bticks%3A%7Bcolor%3A%27%2324292f%27%2CmaxRotation%3A45%2CminRotation%3A45%7D%2Cgrid%3A%7Bdisplay%3Afalse%7D%7D%2Cy%3A%7Bmin%3A0%2Cmax%3A1%2Cticks%3A%7Bcolor%3A%27%2324292f%27%2Cfont%3A%7Bsize%3A10%7D%7D%2Ctitle%3A%7Bdisplay%3Atrue%2Ctext%3A%27Mean+similarity%27%2Ccolor%3A%27%2324292f%27%2Cfont%3A%7Bsize%3A14%7D%7D%2Cgrid%3A%7Bcolor%3A%27%2324292f1a%27%7D%7D%7D%2Cplugins%3A%7Btitle%3A%7Bdisplay%3Atrue%2Ctext%3A%27Mean+similarity+to+the+GitHub+API%27%2Ccolor%3A%27%2324292f%27%2Cfont%3A%7Bsize%3A20%7D%7D%2Clegend%3A%7Bdisplay%3Afalse%7D%2Cdatalabels%3A%7Banchor%3A%27end%27%2Calign%3A%27top%27%2Cformatter%3A%28value++++++++%29+%3D%3E+value.toFixed%283%29%2Ccolor%3A%27%2324292f%27%2Cfont%3A%7Bsize%3A10%7D%7D%7D%7D%7D&w=900&h=400&ref=qc-js&bkg=transparent&f=svg&v=4"></a>
<a href="https://quickchart.io/chart?c=%7Btype%3A%27bar%27%2Cdata%3A%7Blabels%3A%5B%27marked-github%27%2C%27comrak%27%2C%27cmark-gfm%27%2C%27micromark%27%2C%27markdown-rs%27%2C%27remark-rehype%27%2C%27marked%27%2C%27md4x%27%2C%27markdown-it%27%2C%27pulldown-cmark%27%2C%27md4w%27%2C%27showdown%27%2C%27hoedown%27%2C%27commonmark%27%2C%27micro-down%27%2C%27markdown%27%2C%27simple-markdown%27%2C%27nano-markdown%27%2C%27snarkdown%27%5D%2Cdatasets%3A%5B%7Blabel%3A%27Mean+similarity%27%2Cdata%3A%5B0.902%2C0.891%2C0.87%2C0.868%2C0.867%2C0.867%2C0.857%2C0.857%2C0.852%2C0.842%2C0.837%2C0.8%2C0.797%2C0.762%2C0.694%2C0.643%2C0.633%2C0.623%2C0.618%5D%2CbackgroundColor%3A%5B%27hsla%28184%2C+74%25%2C+55%25%2C+0.7%29%27%2C%27hsla%28197%2C+72%25%2C+44%25%2C+0.7%29%27%2C%27hsla%2887%2C+73%25%2C+50%25%2C+0.7%29%27%2C%27hsla%28334%2C+73%25%2C+56%25%2C+0.7%29%27%2C%27hsla%28137%2C+81%25%2C+47%25%2C+0.7%29%27%2C%27hsla%28339%2C+76%25%2C+55%25%2C+0.7%29%27%2C%27hsla%28160%2C+72%25%2C+57%25%2C+0.7%29%27%2C%27hsla%28336%2C+78%25%2C+54%25%2C+0.7%29%27%2C%27hsla%28245%2C+74%25%2C+51%25%2C+0.7%29%27%2C%27hsla%28121%2C+69%25%2C+55%25%2C+0.7%29%27%2C%27hsla%28262%2C+78%25%2C+54%25%2C+0.7%29%27%2C%27hsla%28357%2C+73%25%2C+52%25%2C+0.7%29%27%2C%27hsla%2837%2C+81%25%2C+44%25%2C+0.7%29%27%2C%27hsla%28235%2C+70%25%2C+49%25%2C+0.7%29%27%2C%27hsla%28170%2C+72%25%2C+51%25%2C+0.7%29%27%2C%27hsla%284%2C+70%25%2C+44%25%2C+0.7%29%27%2C%27hsla%28192%2C+80%25%2C+46%25%2C+0.7%29%27%2C%27hsla%28332%2C+74%25%2C+54%25%2C+0.7%29%27%2C%27hsla%28209%2C+72%25%2C+51%25%2C+0.7%29%27%5D%2CborderColor%3A%5B%27hsla%28184%2C+74%25%2C+55%25%2C+1%29%27%2C%27hsla%28197%2C+72%25%2C+44%25%2C+1%29%27%2C%27hsla%2887%2C+73%25%2C+50%25%2C+1%29%27%2C%27hsla%28334%2C+73%25%2C+56%25%2C+1%29%27%2C%27hsla%28137%2C+81%25%2C+47%25%2C+1%29%27%2C%27hsla%28339%2C+76%25%2C+55%25%2C+1%29%27%2C%27hsla%28160%2C+72%25%2C+57%25%2C+1%29%27%2C%27hsla%28336%2C+78%25%2C+54%25%2C+1%29%27%2C%27hsla%28245%2C+74%25%2C+51%25%2C+1%29%27%2C%27hsla%28121%2C+69%25%2C+55%25%2C+1%29%27%2C%27hsla%28262%2C+78%25%2C+54%25%2C+1%29%27%2C%27hsla%28357%2C+73%25%2C+52%25%2C+1%29%27%2C%27hsla%2837%2C+81%25%2C+44%25%2C+1%29%27%2C%27hsla%28235%2C+70%25%2C+49%25%2C+1%29%27%2C%27hsla%28170%2C+72%25%2C+51%25%2C+1%29%27%2C%27hsla%284%2C+70%25%2C+44%25%2C+1%29%27%2C%27hsla%28192%2C+80%25%2C+46%25%2C+1%29%27%2C%27hsla%28332%2C+74%25%2C+54%25%2C+1%29%27%2C%27hsla%28209%2C+72%25%2C+51%25%2C+1%29%27%5D%2CborderWidth%3A1%7D%5D%7D%2Coptions%3A%7Bscales%3A%7Bx%3A%7Bticks%3A%7Bcolor%3A%27%23f0f6fc%27%2CmaxRotation%3A45%2CminRotation%3A45%7D%2Cgrid%3A%7Bdisplay%3Afalse%7D%7D%2Cy%3A%7Bmin%3A0%2Cmax%3A1%2Cticks%3A%7Bcolor%3A%27%23f0f6fc%27%2Cfont%3A%7Bsize%3A10%7D%7D%2Ctitle%3A%7Bdisplay%3Atrue%2Ctext%3A%27Mean+similarity%27%2Ccolor%3A%27%23f0f6fc%27%2Cfont%3A%7Bsize%3A14%7D%7D%2Cgrid%3A%7Bcolor%3A%27%23f0f6fc1a%27%7D%7D%7D%2Cplugins%3A%7Btitle%3A%7Bdisplay%3Atrue%2Ctext%3A%27Mean+similarity+to+the+GitHub+API%27%2Ccolor%3A%27%23f0f6fc%27%2Cfont%3A%7Bsize%3A20%7D%7D%2Clegend%3A%7Bdisplay%3Afalse%7D%2Cdatalabels%3A%7Banchor%3A%27end%27%2Calign%3A%27top%27%2Cformatter%3A%28value++++++++%29+%3D%3E+value.toFixed%283%29%2Ccolor%3A%27%23f0f6fc%27%2Cfont%3A%7Bsize%3A10%7D%7D%7D%7D%7D&w=900&h=400&ref=qc-js&bkg=transparent&f=svg&v=4#gh-dark-mode-only"><img alt="Mean similarity to the GitHub API" src="https://quickchart.io/chart?c=%7Btype%3A%27bar%27%2Cdata%3A%7Blabels%3A%5B%27marked-github%27%2C%27comrak%27%2C%27cmark-gfm%27%2C%27micromark%27%2C%27markdown-rs%27%2C%27remark-rehype%27%2C%27marked%27%2C%27md4x%27%2C%27markdown-it%27%2C%27pulldown-cmark%27%2C%27md4w%27%2C%27showdown%27%2C%27hoedown%27%2C%27commonmark%27%2C%27micro-down%27%2C%27markdown%27%2C%27simple-markdown%27%2C%27nano-markdown%27%2C%27snarkdown%27%5D%2Cdatasets%3A%5B%7Blabel%3A%27Mean+similarity%27%2Cdata%3A%5B0.902%2C0.891%2C0.87%2C0.868%2C0.867%2C0.867%2C0.857%2C0.857%2C0.852%2C0.842%2C0.837%2C0.8%2C0.797%2C0.762%2C0.694%2C0.643%2C0.633%2C0.623%2C0.618%5D%2CbackgroundColor%3A%5B%27hsla%28184%2C+74%25%2C+55%25%2C+0.7%29%27%2C%27hsla%28197%2C+72%25%2C+44%25%2C+0.7%29%27%2C%27hsla%2887%2C+73%25%2C+50%25%2C+0.7%29%27%2C%27hsla%28334%2C+73%25%2C+56%25%2C+0.7%29%27%2C%27hsla%28137%2C+81%25%2C+47%25%2C+0.7%29%27%2C%27hsla%28339%2C+76%25%2C+55%25%2C+0.7%29%27%2C%27hsla%28160%2C+72%25%2C+57%25%2C+0.7%29%27%2C%27hsla%28336%2C+78%25%2C+54%25%2C+0.7%29%27%2C%27hsla%28245%2C+74%25%2C+51%25%2C+0.7%29%27%2C%27hsla%28121%2C+69%25%2C+55%25%2C+0.7%29%27%2C%27hsla%28262%2C+78%25%2C+54%25%2C+0.7%29%27%2C%27hsla%28357%2C+73%25%2C+52%25%2C+0.7%29%27%2C%27hsla%2837%2C+81%25%2C+44%25%2C+0.7%29%27%2C%27hsla%28235%2C+70%25%2C+49%25%2C+0.7%29%27%2C%27hsla%28170%2C+72%25%2C+51%25%2C+0.7%29%27%2C%27hsla%284%2C+70%25%2C+44%25%2C+0.7%29%27%2C%27hsla%28192%2C+80%25%2C+46%25%2C+0.7%29%27%2C%27hsla%28332%2C+74%25%2C+54%25%2C+0.7%29%27%2C%27hsla%28209%2C+72%25%2C+51%25%2C+0.7%29%27%5D%2CborderColor%3A%5B%27hsla%28184%2C+74%25%2C+55%25%2C+1%29%27%2C%27hsla%28197%2C+72%25%2C+44%25%2C+1%29%27%2C%27hsla%2887%2C+73%25%2C+50%25%2C+1%29%27%2C%27hsla%28334%2C+73%25%2C+56%25%2C+1%29%27%2C%27hsla%28137%2C+81%25%2C+47%25%2C+1%29%27%2C%27hsla%28339%2C+76%25%2C+55%25%2C+1%29%27%2C%27hsla%28160%2C+72%25%2C+57%25%2C+1%29%27%2C%27hsla%28336%2C+78%25%2C+54%25%2C+1%29%27%2C%27hsla%28245%2C+74%25%2C+51%25%2C+1%29%27%2C%27hsla%28121%2C+69%25%2C+55%25%2C+1%29%27%2C%27hsla%28262%2C+78%25%2C+54%25%2C+1%29%27%2C%27hsla%28357%2C+73%25%2C+52%25%2C+1%29%27%2C%27hsla%2837%2C+81%25%2C+44%25%2C+1%29%27%2C%27hsla%28235%2C+70%25%2C+49%25%2C+1%29%27%2C%27hsla%28170%2C+72%25%2C+51%25%2C+1%29%27%2C%27hsla%284%2C+70%25%2C+44%25%2C+1%29%27%2C%27hsla%28192%2C+80%25%2C+46%25%2C+1%29%27%2C%27hsla%28332%2C+74%25%2C+54%25%2C+1%29%27%2C%27hsla%28209%2C+72%25%2C+51%25%2C+1%29%27%5D%2CborderWidth%3A1%7D%5D%7D%2Coptions%3A%7Bscales%3A%7Bx%3A%7Bticks%3A%7Bcolor%3A%27%23f0f6fc%27%2CmaxRotation%3A45%2CminRotation%3A45%7D%2Cgrid%3A%7Bdisplay%3Afalse%7D%7D%2Cy%3A%7Bmin%3A0%2Cmax%3A1%2Cticks%3A%7Bcolor%3A%27%23f0f6fc%27%2Cfont%3A%7Bsize%3A10%7D%7D%2Ctitle%3A%7Bdisplay%3Atrue%2Ctext%3A%27Mean+similarity%27%2Ccolor%3A%27%23f0f6fc%27%2Cfont%3A%7Bsize%3A14%7D%7D%2Cgrid%3A%7Bcolor%3A%27%23f0f6fc1a%27%7D%7D%7D%2Cplugins%3A%7Btitle%3A%7Bdisplay%3Atrue%2Ctext%3A%27Mean+similarity+to+the+GitHub+API%27%2Ccolor%3A%27%23f0f6fc%27%2Cfont%3A%7Bsize%3A20%7D%7D%2Clegend%3A%7Bdisplay%3Afalse%7D%2Cdatalabels%3A%7Banchor%3A%27end%27%2Calign%3A%27top%27%2Cformatter%3A%28value++++++++%29+%3D%3E+value.toFixed%283%29%2Ccolor%3A%27%23f0f6fc%27%2Cfont%3A%7Bsize%3A10%7D%7D%7D%7D%7D&w=900&h=400&ref=qc-js&bkg=transparent&f=svg&v=4"></a>
<!--/mdeval-->

Each renderer name links to its full diff against GitHub: every differing case, line by line (`expected/` in those diffs is GitHub's API output).

<!--mdeval block(accuracy.apiTable)-->
| Rank | Renderer | Mean similarity | Structural |
| - | - | - | - |
| 1 | [marked-github](results/diffs/marked-github.diff) | 0.902 | 50.0% |
| 2 | [comrak](results/diffs/comrak.diff) | 0.891 | 43.0% |
| 3 | [cmark-gfm](results/diffs/cmark-gfm.diff) | 0.870 | 41.2% |
| 4 | [micromark](results/diffs/micromark.diff) | 0.868 | 40.4% |
| 5 | [markdown-rs](results/diffs/markdown-rs.diff) | 0.867 | 40.4% |
| 5 | [remark-rehype](results/diffs/remark-rehype.diff) | 0.867 | 39.5% |
| 7 | [marked](results/diffs/marked.diff) | 0.857 | 39.5% |
| 7 | [md4x](results/diffs/md4x.diff) | 0.857 | 38.6% |
| 9 | [markdown-it](results/diffs/markdown-it.diff) | 0.852 | 36.8% |
| 10 | [pulldown-cmark](results/diffs/pulldown-cmark.diff) | 0.842 | 38.6% |
| 11 | [md4w](results/diffs/md4w.diff) | 0.837 | 34.2% |
| 12 | [showdown](results/diffs/showdown.diff) | 0.800 | 31.6% |
| 13 | [hoedown](results/diffs/hoedown.diff) | 0.797 | 30.7% |
| 14 | [commonmark](results/diffs/commonmark.diff) | 0.762 | 36.8% |
| 15 | [micro-down](results/diffs/micro-down.diff) | 0.694 | 21.1% |
| 16 | [markdown](results/diffs/markdown.diff) | 0.643 | 20.2% |
| 17 | [simple-markdown](results/diffs/simple-markdown.diff) | 0.633 | 4.4% |
| 18 | [nano-markdown](results/diffs/nano-markdown.diff) | 0.623 | 15.8% |
| 19 | [snarkdown](results/diffs/snarkdown.diff) | 0.618 | 5.3% |
<!--/mdeval-->

<details>
<summary>Per-category mean similarity (all corpus categories)</summary>

<!--mdeval block(accuracy.apiByCategory)-->
| Rank | Renderer | comments (n=15) | commonmark (n=30) | edge (n=21) | gfm (n=20) | github (n=13) | markdown-in-html (n=15) |
| - | - | - | - | - | - | - | - |
| 1 | marked-github | 0.665 | 0.950 | 0.929 | 0.924 | 0.891 | 0.983 |
| 2 | comrak | 0.643 | 0.935 | 0.928 | 0.960 | 0.798 | 0.983 |
| 3 | cmark-gfm | 0.643 | 0.935 | 0.928 | 0.925 | 0.674 | 0.983 |
| 4 | micromark | 0.643 | 0.935 | 0.899 | 0.925 | 0.698 | 0.983 |
| 5 | markdown-rs | 0.643 | 0.935 | 0.899 | 0.925 | 0.694 | 0.983 |
| 5 | remark-rehype | 0.643 | 0.935 | 0.899 | 0.919 | 0.698 | 0.983 |
| 7 | marked | 0.643 | 0.935 | 0.899 | 0.913 | 0.625 | 0.983 |
| 7 | md4x | 0.634 | 0.935 | 0.880 | 0.896 | 0.688 | 0.983 |
| 9 | markdown-it | 0.643 | 0.935 | 0.899 | 0.886 | 0.625 | 0.983 |
| 10 | pulldown-cmark | 0.643 | 0.935 | 0.899 | 0.814 | 0.642 | 0.983 |
| 11 | md4w | 0.608 | 0.904 | 0.896 | 0.900 | 0.611 | 0.959 |
| 12 | showdown | 0.586 | 0.926 | 0.833 | 0.793 | 0.673 | 0.834 |
| 13 | hoedown | 0.557 | 0.906 | 0.852 | 0.787 | 0.657 | 0.878 |
| 14 | commonmark | 0.497 | 0.935 | 0.869 | 0.508 | 0.625 | 0.983 |
| 15 | micro-down | 0.415 | 0.838 | 0.803 | 0.660 | 0.569 | 0.684 |
| 16 | markdown | 0.384 | 0.845 | 0.778 | 0.516 | 0.609 | 0.508 |
| 17 | simple-markdown | 0.466 | 0.708 | 0.699 | 0.705 | 0.520 | 0.555 |
| 18 | nano-markdown | 0.346 | 0.765 | 0.763 | 0.481 | 0.622 | 0.609 |
| 19 | snarkdown | 0.408 | 0.758 | 0.701 | 0.452 | 0.493 | 0.763 |
<!--/mdeval-->

</details>

### vs official GFM spec (<!--mdeval accuracy.specTotal-->660<!--/mdeval--> examples)

Reference HTML from the cmark-gfm spec suite (unsanitized; no `rel="nofollow"`, no GitHub decorations). The per-extension table below shows mean similarity on each GFM extension section, with its example count n. The task-list section has no column because both of its examples are tagged `disabled` upstream.

<!--mdeval block(accuracy.specTable)-->
| Rank | Renderer | Mean similarity | Structural |
| - | - | - | - |
| 1 | comrak | 1.000 | 100.0% |
| 2 | remark-rehype | 0.996 | 98.3% |
| 2 | markdown-rs | 0.996 | 97.9% |
| 2 | micromark | 0.996 | 97.9% |
| 2 | cmark-gfm | 0.996 | 98.3% |
| 6 | markdown-it | 0.994 | 97.4% |
| 7 | md4x | 0.993 | 97.7% |
| 8 | pulldown-cmark | 0.989 | 96.5% |
| 9 | marked | 0.986 | 95.0% |
| 10 | marked-github | 0.982 | 91.7% |
| 10 | commonmark | 0.982 | 95.6% |
| 12 | md4w | 0.965 | 90.2% |
| 13 | hoedown | 0.827 | 57.1% |
| 14 | showdown | 0.819 | 57.0% |
| 15 | markdown | 0.730 | 41.1% |
| 16 | micro-down | 0.625 | 25.6% |
| 17 | nano-markdown | 0.575 | 20.8% |
| 18 | snarkdown | 0.493 | 3.6% |
| 19 | simple-markdown | 0.456 | 6.8% |
<!--/mdeval-->

<details>
<summary>Per-extension mean similarity (each GFM extension section)</summary>

<!--mdeval block(accuracy.specByExtension)-->
| Rank | Renderer | Tables (n=8) | Strikethrough (n=2) | Autolinks (n=11) | Disallowed Raw HTML (n=1) |
| - | - | - | - | - | - |
| 1 | comrak | 1.000 | 1.000 | 1.000 | 1.000 |
| 2 | remark-rehype | 1.000 | 1.000 | 0.988 | 0.571 |
| 2 | markdown-rs | 1.000 | 1.000 | 0.988 | 1.000 |
| 2 | micromark | 1.000 | 1.000 | 0.988 | 1.000 |
| 2 | cmark-gfm | 1.000 | 1.000 | 1.000 | 1.000 |
| 6 | markdown-it | 0.981 | 0.875 | 0.866 | 0.571 |
| 7 | md4x | 0.892 | 1.000 | 0.873 | 0.571 |
| 8 | pulldown-cmark | 0.971 | 1.000 | 0.605 | 0.571 |
| 9 | marked | 1.000 | 1.000 | 1.000 | 0.571 |
| 10 | marked-github | 1.000 | 1.000 | 0.956 | 0.571 |
| 10 | commonmark | 0.365 | 0.808 | 0.605 | 0.571 |
| 12 | md4w | 0.888 | 1.000 | 0.886 | 0.571 |
| 13 | hoedown | 0.885 | 1.000 | 0.990 | 0.571 |
| 14 | showdown | 0.788 | 1.000 | 0.907 | 0.571 |
| 15 | markdown | 0.356 | 0.808 | 0.594 | 0.550 |
| 16 | micro-down | 0.552 | 0.667 | 0.597 | 0.550 |
| 17 | nano-markdown | 0.319 | 1.000 | 0.610 | 0.571 |
| 18 | snarkdown | 0.338 | 0.436 | 0.273 | 0.550 |
| 19 | simple-markdown | 0.757 | 0.603 | 0.229 | 0.429 |
<!--/mdeval-->

</details>

## Speed

Single mixed workload: the entire <!--mdeval speed.corpusKb-->6.5<!--/mdeval--> KB fixture corpus rendered per op (`mitata`, <!--mdeval speed.context-->node 26.13.0, Apple M2 Max<!--/mdeval-->).

> [!NOTE]
> The figures come from the last `pnpm bench` run on one machine (`results/speed.json`), so treat them as relative, not absolute. Renderers within <!--mdeval tiePercent-->5<!--/mdeval-->% of each other can swap places between runs, so the verdict lists them together.

<!--mdeval block(speed.table)-->
| Rank | Renderer | Avg / render | Throughput | Relative |
| - | - | - | - | - |
| 1 | pulldown-cmark | 0.054 ms | 18,685 ops/s | 1.00× (fastest) |
| 2 | hoedown | 0.056 ms | 17,941 ops/s | 1.04× slower |
| 3 | md4w | 0.066 ms | 15,052 ops/s | 1.24× slower |
| 4 | md4x | 0.075 ms | 13,415 ops/s | 1.39× slower |
| 5 | nano-markdown | 0.140 ms | 7,154 ops/s | 2.61× slower |
| 6 | comrak | 0.193 ms | 5,190 ops/s | 3.60× slower |
| 7 | cmark-gfm | 0.196 ms | 5,106 ops/s | 3.66× slower |
| 8 | commonmark | 0.239 ms | 4,192 ops/s | 4.46× slower |
| 9 | snarkdown | 0.279 ms | 3,589 ops/s | 5.21× slower |
| 10 | markdown-it | 0.420 ms | 2,378 ops/s | 7.86× slower |
| 11 | marked | 0.450 ms | 2,222 ops/s | 8.41× slower |
| 12 | micro-down | 0.491 ms | 2,037 ops/s | 9.17× slower |
| 13 | markdown | 0.828 ms | 1,207 ops/s | 15.48× slower |
| 14 | marked-github | 1.174 ms | 852 ops/s | 21.93× slower |
| 15 | markdown-rs | 1.204 ms | 830 ops/s | 22.50× slower |
| 16 | simple-markdown | 1.245 ms | 803 ops/s | 23.27× slower |
| 17 | showdown | 2.227 ms | 449 ops/s | 41.61× slower |
| 18 | micromark | 5.133 ms | 195 ops/s | 95.91× slower |
| 19 | remark-rehype | 6.757 ms | 148 ops/s | 126.25× slower |
<!--/mdeval-->

## Verdict

### Accuracy

- **Closest to GitHub (API set):** <!--mdeval code(accuracy.summary.apiWinner)-->`marked-github`<!--/mdeval-->, mean similarity <!--mdeval accuracy.summary.apiWinnerSimilarity-->0.902<!--/mdeval-->, structural match <!--mdeval accuracy.summary.apiWinnerStructural-->50.0%<!--/mdeval-->.
- **Closest to the GFM spec:** <!--mdeval code(accuracy.summary.specWinner)-->`comrak`<!--/mdeval-->, mean similarity <!--mdeval accuracy.summary.specWinnerSimilarity-->1.000<!--/mdeval-->.
- The composed **`marked-github`** pipeline (marked + highlight.js + GitHub alerts + footnotes + emoji + `rel="nofollow"`) tops the API set: adding GitHub's post-processing closes far more of the gap than any single engine can. Among raw engines, the reference-grade ones (<!--mdeval referenceEngines-->`comrak`, `remark-rehype`, `markdown-rs`, `micromark`, and `cmark-gfm`<!--/mdeval-->) cluster at the top and lead the GFM-spec set.
- On the spec set (pure GFM correctness, no GitHub chrome), those engines reach 0.996 mean similarity or higher. `commonmark` collapses on tables (no GFM), and the small and older parsers (`markdown`, `micro-down`, `nano-markdown`, `snarkdown`, `simple-markdown`) diverge the most, all below 0.75. `hoedown` and `showdown` come next, near 0.82.

### Speed

- **Fastest:** <!--mdeval fastestLabel-->[`pulldown-cmark`](https://github.com/raphlinus/pulldown-cmark) and [`hoedown`](https://github.com/hoedown/node-hoedown) (within 5% of each other)<!--/mdeval-->. **Slowest:** <!--mdeval slowestLabel-->`remark-rehype`<!--/mdeval-->.
- **Fastest five:** <!--mdeval fastestFive-->`pulldown-cmark`, `hoedown`, `md4w`, `md4x`, and `nano-markdown`<!--/mdeval-->. The native and WASM engines in this comparison are the directly-bound Rust crates (`pulldown-cmark`, `comrak`), native C (`hoedown`, `cmark-gfm`), and the two [md4c](https://github.com/mity/md4c)-based engines: the WASM build `md4w` and the Zig port `md4x` (an N-API addon). The unified/micromark pipeline (`micromark`, `remark-rehype`) trades speed for correctness, and `marked-github` pays for running syntax highlighting.
- **`comrak` is a strong all-rounder:** the closest single engine to the GitHub API and the only renderer that structurally matches every GFM spec example, at native Rust speed. `cmark-gfm` misses 11 spec examples (9 emphasis, 2 HTML comments): the npm package bundles the C engine at `0.29.0.gfm.0`, older than the spec's `0.29.0.gfm.13`. Those 9 emphasis examples are where `comrak` pulls ahead: GitHub collapses nested strong emphasis there, and `comrak` is the only renderer that matches it ([details](notes/gfm-renderer-comparison/scoring.md#commonmark-029-emphasis-examples)).

### Why no renderer matches the API

The residual gap to the GitHub API is almost entirely GitHub **post-processing that most markdown renderers do not do**:

- `rel="nofollow"` added to every link.
- Server-side **syntax highlighting** of fenced code (`<span class="pl-*">`).
- **Image proxying** through `camo.githubusercontent.com` + wrapping links.
- **Alerts** (`> [!NOTE]`) rendered with injected octicon SVGs. `comrak` renders the alert markup without the SVGs, and `pulldown-cmark` adds only a class to the `<blockquote>`.
- **`@mention`** hovercard links and **emoji** shortcode → Unicode substitution (`comrak` substitutes emoji).
- Task-list ARIA attributes (`aria-label`, `id`) and classes (`class="task-list-item-checkbox"`, which `comrak` also adds).
- HTML sanitization (e.g. stripping `class` from raw `<div>`s) and the tagfilter.
- HTML **comments stripped** as raw HTML, but kept literal inside code spans/blocks (with `class="notranslate"`), split by `|` in tables, and *unclosed* comments escaped as text. This `comments` category is the hardest: no renderer gets more than 1/15 structural matches.

For pure **GFM correctness**, <!--mdeval referenceEngines-->`comrak`, `remark-rehype`, `markdown-rs`, `micromark`, and `cmark-gfm`<!--/mdeval--> are effectively exact. To *visually* reproduce GitHub, any of them still needs a post-processing layer (highlighter, link/image rewriting, and, for most of them, alert and emoji plugins), which is exactly what `marked-github` demonstrates.

### Landscape notes

The <!--mdeval renderers.length-->19<!--/mdeval--> renderers span pure-JS parsers, official Rust crates bound directly via [N-API](https://nodejs.org/api/n-api.html) (`pulldown-cmark`, `comrak`, `markdown-rs`), native C bindings (`cmark-gfm`; `hoedown` via a hand-written N-API binding since its bundled V8 binding no longer compiles on Node 24), two md4c-based engines (`md4w`, a WASM build of md4c, and `md4x`, a Zig port of md4c loaded as an N-API addon), and a composed GitHub-emulation pipeline. Findings from widening the search:

- There is **no maintained drop-in "GitHub renderer" package**: `hubdown` does only emoji + slugs (no GFM), and `marky-markdown` is deprecated with a native dep that fails to build. You compose one.
- **Old native bindings don't build on modern Node**: `hoedown`/`sundown`-era addons use V8 APIs removed since ~2016; a minimal N-API shim over their intact C engine is the workaround.
- **Tiny parsers** (`snarkdown`, `nano-markdown`, `micro-down`, `simple-markdown`, `markdown`) implement little or no GFM, so they work as size baselines but aren't GitHub-faithful.
