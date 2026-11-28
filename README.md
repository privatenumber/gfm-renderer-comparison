# GFM renderer comparison

<!--mdeval
import { code } from 'md-pen';

import { renderers } from './lib/renderers/index.ts';
import { computeAccuracy } from './lib/report/accuracy.ts';
import { computeSpeed } from './lib/report/speed.ts';
import { buildRendererTable, linkRenderer } from './lib/report/renderers.ts';

const accuracy = await computeAccuracy();
const speed = await computeSpeed();
const rendererTable = buildRendererTable();

// Reference-grade engines that lead the GFM-spec set; cmark-gfm only when built.
const hasCmark = renderers.some(renderer => renderer.name === 'cmark-gfm');
const specLeaders = hasCmark
	? '`micromark`, `remark-rehype`, `comrak`, and `cmark-gfm`'
	: '`micromark`, `remark-rehype`, and `comrak`';

// Fastest renderer label (linked to its repo), noting when a native C engine takes the top spot.
const fastestLabel = linkRenderer(speed.summary.fastest)
	+ (speed.summary.fastest === 'cmark-gfm' ? ' (a native C engine)' : '');
-->

Compares JavaScript GFM renderers against **GitHub's own markdown rendering** for accuracy and speed. There's no maintained drop-in "render like GitHub" package, so this benchmarks the field (pure-JS parsers, WASM/native engines, and a composed pipeline) against two ground-truth sets.

**TL;DR**

- **Closest to GitHub's output:** <!--mdeval linkRenderer(accuracy.summary.apiWinner)-->[`marked-github`](https://github.com/markedjs/marked)<!--/mdeval--> (mean similarity <!--mdeval accuracy.summary.apiWinnerSimilarity-->0.900<!--/mdeval-->, structural <!--mdeval accuracy.summary.apiWinnerStructural-->49.1%<!--/mdeval-->). A composed pipeline, not a single engine.
- **Most accurate raw engine** (vs the GFM spec): <!--mdeval linkRenderer(accuracy.summary.specWinner)-->[`remark-rehype`](https://github.com/remarkjs/remark-gfm)<!--/mdeval--> (mean similarity <!--mdeval accuracy.summary.specWinnerSimilarity-->0.993<!--/mdeval-->).
- **Fastest:** <!--mdeval fastestLabel-->[`pulldown-cmark`](https://github.com/raphlinus/pulldown-cmark)<!--/mdeval-->.
- **Best all-rounder:** <!--mdeval linkRenderer('comrak')-->[`comrak`](https://github.com/kivikakk/comrak)<!--/mdeval-->, with reference-grade accuracy (matches <!--mdeval linkRenderer('cmark-gfm')-->[`cmark-gfm`](https://github.com/BinaryMuse/node-cmark-gfm)<!--/mdeval--> across the GFM spec) at native Rust speed.

**Renderers** (<!--mdeval renderers.length-->18<!--/mdeval-->), ordered by most recent commit so the least-maintained sink to the bottom:

<!--mdeval block(rendererTable)-->
| Renderer | Version | Published | Last commit |
| - | - | - | - |
| [`pulldown-cmark`](https://github.com/raphlinus/pulldown-cmark) | [`0.13.4`](https://crates.io/crates/pulldown-cmark/0.13.4) | 2026-05-20 | [2026-06-01](https://github.com/pulldown-cmark/pulldown-cmark/commit/7d05556009be40944313fcf0f8aa7882ec7ab5f8) |
| [`marked`](https://github.com/markedjs/marked) | [`18.0.4`](https://www.npmjs.com/package/marked/v/18.0.4) | 2026-05-19 | [2026-06-01](https://github.com/markedjs/marked/commit/c1a86f00ccd81144422f1a4194756bd48111c531) |
| [`marked-github`](https://github.com/markedjs/marked) | [`marked@18.0.4`](https://www.npmjs.com/package/marked/v/18.0.4) | 2026-05-19 | [2026-06-01](https://github.com/markedjs/marked/commit/c1a86f00ccd81144422f1a4194756bd48111c531) |
| [`markdown-it`](https://github.com/markdown-it/markdown-it) | [`14.2.0`](https://www.npmjs.com/package/markdown-it/v/14.2.0) | 2026-05-23 | [2026-05-26](https://github.com/markdown-it/markdown-it/commit/83450e2bc3836ad9f68f652e5685031e9dce4897) |
| [`comrak`](https://github.com/kivikakk/comrak) | [`0.52.0`](https://crates.io/crates/comrak/0.52.0) | 2026-04-04 | [2026-05-19](https://github.com/kivikakk/comrak/commit/d2da7a055008a8ccde18cc1c88a06a04de69fa99) |
| [`simple-markdown`](https://github.com/Khan/perseus/tree/HEAD/packages/simple-markdown) | [`@khanacademy/simple-markdown@2.2.3`](https://www.npmjs.com/package/@khanacademy/simple-markdown/v/2.2.3) | 2026-05-07 | [2026-05-07](https://github.com/Khan/perseus/commit/2a9ddcad17afb38a274720def487f338ccdc8dec) |
| [`commonmark`](https://github.com/commonmark/commonmark.js) | [`0.31.2`](https://www.npmjs.com/package/commonmark/v/0.31.2) | 2024-09-19 | [2026-03-01](https://github.com/commonmark/commonmark.js/commit/497bdcc8f8bf8400e99d7741f049233820048c8a) |
| [`showdown`](https://github.com/showdownjs/showdown) | [`2.1.0`](https://www.npmjs.com/package/showdown/v/2.1.0) | 2022-04-21 | [2026-01-02](https://github.com/showdownjs/showdown/commit/2a8a64eb3dd137dc456fd016322a78cde66136d7) |
| [`md4w`](https://github.com/ije/md4w) | [`0.2.7`](https://www.npmjs.com/package/md4w/v/0.2.7) | 2025-05-28 | [2025-05-28](https://github.com/ije/md4w/commit/1ae005b08cfe9286ba22752b52ea244d91101f3a) |
| [`micromark`](https://github.com/micromark/micromark) | [`4.0.2`](https://www.npmjs.com/package/micromark/v/4.0.2) | 2025-02-27 | [2025-05-10](https://github.com/micromark/micromark/commit/774a70c6bae6dd94486d3385dbd9a0f14550b709) |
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

1. **GitHub API**: `POST https://api.github.com/markdown` (`mode: gfm`, no repo context), cached beside each case as `corpus/<category>/<id>.html`. The real "render like a README" target, including GitHub's sanitization and post-processing.
2. **[Official GFM spec](https://github.github.com/gfm/)**: the <!--mdeval accuracy.specTotal-->672<!--/mdeval--> cmark-gfm reference examples (`corpus/spec.json`), unsanitized and decoration-free.

Outputs are compared with no lossy pre-normalization: each is parsed to an HTML tree and flattened to a token stream, then an [LCS](https://en.wikipedia.org/wiki/Longest_common_subsequence) diff reports *every* differing token, categorized (tag / attribute / text / comment). Parsing ignores only genuinely insignificant things: attribute order, inter-block whitespace, and boolean-attribute spelling.

```mermaid
flowchart LR
    MD[Markdown case] --> REN[Renderer under test]
    REN --> OUT[Rendered HTML]
    OUT --> TOK["Parse to tree, flatten to tokens"]
    GT[Ground-truth HTML] --> TOK2["Parse to tree, flatten to tokens"]
    TOK --> DIFF[LCS token diff]
    TOK2 --> DIFF
    DIFF --> MET["Metrics: mean similarity, structural, exact"]
```

Three metrics summarize each renderer against a target:

- **Mean similarity**: mean [Sørensen–Dice](https://en.wikipedia.org/wiki/Dice-S%C3%B8rensen_coefficient) structural similarity over the token streams; 1.0 = structurally identical.
- **Structural**: % of cases with *zero* tree diffs.
- **Exact**: % byte-identical (strictest).

## Accuracy

### vs GitHub API (<!--mdeval accuracy.total-->112<!--/mdeval--> cases)

<!--mdeval block(accuracy.apiChart)-->
<a href="https://quickchart.io/chart?c=%7Btype%3A%27bar%27%2Cdata%3A%7Blabels%3A%5B%27marked-github%27%2C%27comrak%27%2C%27cmark-gfm%27%2C%27micromark%27%2C%27remark-rehype%27%2C%27marked%27%2C%27markdown-it%27%2C%27pulldown-cmark%27%2C%27md4w%27%2C%27markdown-rs%27%2C%27hoedown%27%2C%27showdown%27%2C%27commonmark%27%2C%27micro-down%27%2C%27markdown%27%2C%27simple-markdown%27%2C%27nano-markdown%27%2C%27snarkdown%27%5D%2Cdatasets%3A%5B%7Blabel%3A%27Mean+similarity%27%2Cdata%3A%5B0.9%2C0.871%2C0.867%2C0.864%2C0.863%2C0.854%2C0.849%2C0.838%2C0.834%2C0.809%2C0.793%2C0.791%2C0.756%2C0.689%2C0.648%2C0.631%2C0.621%2C0.613%5D%2CbackgroundColor%3A%5B%27hsla%28184%2C+74%25%2C+55%25%2C+0.7%29%27%2C%27hsla%28197%2C+72%25%2C+44%25%2C+0.7%29%27%2C%27hsla%2887%2C+73%25%2C+50%25%2C+0.7%29%27%2C%27hsla%28334%2C+73%25%2C+56%25%2C+0.7%29%27%2C%27hsla%28339%2C+76%25%2C+55%25%2C+0.7%29%27%2C%27hsla%28160%2C+72%25%2C+57%25%2C+0.7%29%27%2C%27hsla%28245%2C+74%25%2C+51%25%2C+0.7%29%27%2C%27hsla%28121%2C+69%25%2C+55%25%2C+0.7%29%27%2C%27hsla%28262%2C+78%25%2C+54%25%2C+0.7%29%27%2C%27hsla%28137%2C+81%25%2C+47%25%2C+0.7%29%27%2C%27hsla%2837%2C+81%25%2C+44%25%2C+0.7%29%27%2C%27hsla%28357%2C+73%25%2C+52%25%2C+0.7%29%27%2C%27hsla%28235%2C+70%25%2C+49%25%2C+0.7%29%27%2C%27hsla%28170%2C+72%25%2C+51%25%2C+0.7%29%27%2C%27hsla%284%2C+70%25%2C+44%25%2C+0.7%29%27%2C%27hsla%28192%2C+80%25%2C+46%25%2C+0.7%29%27%2C%27hsla%28332%2C+74%25%2C+54%25%2C+0.7%29%27%2C%27hsla%28209%2C+72%25%2C+51%25%2C+0.7%29%27%5D%2CborderColor%3A%5B%27hsla%28184%2C+74%25%2C+55%25%2C+1%29%27%2C%27hsla%28197%2C+72%25%2C+44%25%2C+1%29%27%2C%27hsla%2887%2C+73%25%2C+50%25%2C+1%29%27%2C%27hsla%28334%2C+73%25%2C+56%25%2C+1%29%27%2C%27hsla%28339%2C+76%25%2C+55%25%2C+1%29%27%2C%27hsla%28160%2C+72%25%2C+57%25%2C+1%29%27%2C%27hsla%28245%2C+74%25%2C+51%25%2C+1%29%27%2C%27hsla%28121%2C+69%25%2C+55%25%2C+1%29%27%2C%27hsla%28262%2C+78%25%2C+54%25%2C+1%29%27%2C%27hsla%28137%2C+81%25%2C+47%25%2C+1%29%27%2C%27hsla%2837%2C+81%25%2C+44%25%2C+1%29%27%2C%27hsla%28357%2C+73%25%2C+52%25%2C+1%29%27%2C%27hsla%28235%2C+70%25%2C+49%25%2C+1%29%27%2C%27hsla%28170%2C+72%25%2C+51%25%2C+1%29%27%2C%27hsla%284%2C+70%25%2C+44%25%2C+1%29%27%2C%27hsla%28192%2C+80%25%2C+46%25%2C+1%29%27%2C%27hsla%28332%2C+74%25%2C+54%25%2C+1%29%27%2C%27hsla%28209%2C+72%25%2C+51%25%2C+1%29%27%5D%2CborderWidth%3A1%7D%5D%7D%2Coptions%3A%7Bscales%3A%7Bx%3A%7Bticks%3A%7Bcolor%3A%27%2324292f%27%2CmaxRotation%3A45%2CminRotation%3A45%7D%2Cgrid%3A%7Bdisplay%3Afalse%7D%7D%2Cy%3A%7Bmin%3A0%2Cmax%3A1%2Cticks%3A%7Bcolor%3A%27%2324292f%27%2Cfont%3A%7Bsize%3A10%7D%7D%2Ctitle%3A%7Bdisplay%3Atrue%2Ctext%3A%27Mean+similarity%27%2Ccolor%3A%27%2324292f%27%2Cfont%3A%7Bsize%3A14%7D%7D%2Cgrid%3A%7Bcolor%3A%27%2324292f1a%27%7D%7D%7D%2Cplugins%3A%7Btitle%3A%7Bdisplay%3Atrue%2Ctext%3A%27Mean+similarity+to+the+GitHub+API%27%2Ccolor%3A%27%2324292f%27%2Cfont%3A%7Bsize%3A20%7D%7D%2Clegend%3A%7Bdisplay%3Afalse%7D%2Cdatalabels%3A%7Banchor%3A%27end%27%2Calign%3A%27top%27%2Cformatter%3A%28value++++++++%29+%3D%3E+value.toFixed%283%29%2Ccolor%3A%27%2324292f%27%2Cfont%3A%7Bsize%3A10%7D%7D%7D%7D%7D&w=900&h=400&ref=qc-js&bkg=transparent&f=svg&v=4#gh-light-mode-only"><img alt="Mean similarity to the GitHub API" src="https://quickchart.io/chart?c=%7Btype%3A%27bar%27%2Cdata%3A%7Blabels%3A%5B%27marked-github%27%2C%27comrak%27%2C%27cmark-gfm%27%2C%27micromark%27%2C%27remark-rehype%27%2C%27marked%27%2C%27markdown-it%27%2C%27pulldown-cmark%27%2C%27md4w%27%2C%27markdown-rs%27%2C%27hoedown%27%2C%27showdown%27%2C%27commonmark%27%2C%27micro-down%27%2C%27markdown%27%2C%27simple-markdown%27%2C%27nano-markdown%27%2C%27snarkdown%27%5D%2Cdatasets%3A%5B%7Blabel%3A%27Mean+similarity%27%2Cdata%3A%5B0.9%2C0.871%2C0.867%2C0.864%2C0.863%2C0.854%2C0.849%2C0.838%2C0.834%2C0.809%2C0.793%2C0.791%2C0.756%2C0.689%2C0.648%2C0.631%2C0.621%2C0.613%5D%2CbackgroundColor%3A%5B%27hsla%28184%2C+74%25%2C+55%25%2C+0.7%29%27%2C%27hsla%28197%2C+72%25%2C+44%25%2C+0.7%29%27%2C%27hsla%2887%2C+73%25%2C+50%25%2C+0.7%29%27%2C%27hsla%28334%2C+73%25%2C+56%25%2C+0.7%29%27%2C%27hsla%28339%2C+76%25%2C+55%25%2C+0.7%29%27%2C%27hsla%28160%2C+72%25%2C+57%25%2C+0.7%29%27%2C%27hsla%28245%2C+74%25%2C+51%25%2C+0.7%29%27%2C%27hsla%28121%2C+69%25%2C+55%25%2C+0.7%29%27%2C%27hsla%28262%2C+78%25%2C+54%25%2C+0.7%29%27%2C%27hsla%28137%2C+81%25%2C+47%25%2C+0.7%29%27%2C%27hsla%2837%2C+81%25%2C+44%25%2C+0.7%29%27%2C%27hsla%28357%2C+73%25%2C+52%25%2C+0.7%29%27%2C%27hsla%28235%2C+70%25%2C+49%25%2C+0.7%29%27%2C%27hsla%28170%2C+72%25%2C+51%25%2C+0.7%29%27%2C%27hsla%284%2C+70%25%2C+44%25%2C+0.7%29%27%2C%27hsla%28192%2C+80%25%2C+46%25%2C+0.7%29%27%2C%27hsla%28332%2C+74%25%2C+54%25%2C+0.7%29%27%2C%27hsla%28209%2C+72%25%2C+51%25%2C+0.7%29%27%5D%2CborderColor%3A%5B%27hsla%28184%2C+74%25%2C+55%25%2C+1%29%27%2C%27hsla%28197%2C+72%25%2C+44%25%2C+1%29%27%2C%27hsla%2887%2C+73%25%2C+50%25%2C+1%29%27%2C%27hsla%28334%2C+73%25%2C+56%25%2C+1%29%27%2C%27hsla%28339%2C+76%25%2C+55%25%2C+1%29%27%2C%27hsla%28160%2C+72%25%2C+57%25%2C+1%29%27%2C%27hsla%28245%2C+74%25%2C+51%25%2C+1%29%27%2C%27hsla%28121%2C+69%25%2C+55%25%2C+1%29%27%2C%27hsla%28262%2C+78%25%2C+54%25%2C+1%29%27%2C%27hsla%28137%2C+81%25%2C+47%25%2C+1%29%27%2C%27hsla%2837%2C+81%25%2C+44%25%2C+1%29%27%2C%27hsla%28357%2C+73%25%2C+52%25%2C+1%29%27%2C%27hsla%28235%2C+70%25%2C+49%25%2C+1%29%27%2C%27hsla%28170%2C+72%25%2C+51%25%2C+1%29%27%2C%27hsla%284%2C+70%25%2C+44%25%2C+1%29%27%2C%27hsla%28192%2C+80%25%2C+46%25%2C+1%29%27%2C%27hsla%28332%2C+74%25%2C+54%25%2C+1%29%27%2C%27hsla%28209%2C+72%25%2C+51%25%2C+1%29%27%5D%2CborderWidth%3A1%7D%5D%7D%2Coptions%3A%7Bscales%3A%7Bx%3A%7Bticks%3A%7Bcolor%3A%27%2324292f%27%2CmaxRotation%3A45%2CminRotation%3A45%7D%2Cgrid%3A%7Bdisplay%3Afalse%7D%7D%2Cy%3A%7Bmin%3A0%2Cmax%3A1%2Cticks%3A%7Bcolor%3A%27%2324292f%27%2Cfont%3A%7Bsize%3A10%7D%7D%2Ctitle%3A%7Bdisplay%3Atrue%2Ctext%3A%27Mean+similarity%27%2Ccolor%3A%27%2324292f%27%2Cfont%3A%7Bsize%3A14%7D%7D%2Cgrid%3A%7Bcolor%3A%27%2324292f1a%27%7D%7D%7D%2Cplugins%3A%7Btitle%3A%7Bdisplay%3Atrue%2Ctext%3A%27Mean+similarity+to+the+GitHub+API%27%2Ccolor%3A%27%2324292f%27%2Cfont%3A%7Bsize%3A20%7D%7D%2Clegend%3A%7Bdisplay%3Afalse%7D%2Cdatalabels%3A%7Banchor%3A%27end%27%2Calign%3A%27top%27%2Cformatter%3A%28value++++++++%29+%3D%3E+value.toFixed%283%29%2Ccolor%3A%27%2324292f%27%2Cfont%3A%7Bsize%3A10%7D%7D%7D%7D%7D&w=900&h=400&ref=qc-js&bkg=transparent&f=svg&v=4"></a>
<a href="https://quickchart.io/chart?c=%7Btype%3A%27bar%27%2Cdata%3A%7Blabels%3A%5B%27marked-github%27%2C%27comrak%27%2C%27cmark-gfm%27%2C%27micromark%27%2C%27remark-rehype%27%2C%27marked%27%2C%27markdown-it%27%2C%27pulldown-cmark%27%2C%27md4w%27%2C%27markdown-rs%27%2C%27hoedown%27%2C%27showdown%27%2C%27commonmark%27%2C%27micro-down%27%2C%27markdown%27%2C%27simple-markdown%27%2C%27nano-markdown%27%2C%27snarkdown%27%5D%2Cdatasets%3A%5B%7Blabel%3A%27Mean+similarity%27%2Cdata%3A%5B0.9%2C0.871%2C0.867%2C0.864%2C0.863%2C0.854%2C0.849%2C0.838%2C0.834%2C0.809%2C0.793%2C0.791%2C0.756%2C0.689%2C0.648%2C0.631%2C0.621%2C0.613%5D%2CbackgroundColor%3A%5B%27hsla%28184%2C+74%25%2C+55%25%2C+0.7%29%27%2C%27hsla%28197%2C+72%25%2C+44%25%2C+0.7%29%27%2C%27hsla%2887%2C+73%25%2C+50%25%2C+0.7%29%27%2C%27hsla%28334%2C+73%25%2C+56%25%2C+0.7%29%27%2C%27hsla%28339%2C+76%25%2C+55%25%2C+0.7%29%27%2C%27hsla%28160%2C+72%25%2C+57%25%2C+0.7%29%27%2C%27hsla%28245%2C+74%25%2C+51%25%2C+0.7%29%27%2C%27hsla%28121%2C+69%25%2C+55%25%2C+0.7%29%27%2C%27hsla%28262%2C+78%25%2C+54%25%2C+0.7%29%27%2C%27hsla%28137%2C+81%25%2C+47%25%2C+0.7%29%27%2C%27hsla%2837%2C+81%25%2C+44%25%2C+0.7%29%27%2C%27hsla%28357%2C+73%25%2C+52%25%2C+0.7%29%27%2C%27hsla%28235%2C+70%25%2C+49%25%2C+0.7%29%27%2C%27hsla%28170%2C+72%25%2C+51%25%2C+0.7%29%27%2C%27hsla%284%2C+70%25%2C+44%25%2C+0.7%29%27%2C%27hsla%28192%2C+80%25%2C+46%25%2C+0.7%29%27%2C%27hsla%28332%2C+74%25%2C+54%25%2C+0.7%29%27%2C%27hsla%28209%2C+72%25%2C+51%25%2C+0.7%29%27%5D%2CborderColor%3A%5B%27hsla%28184%2C+74%25%2C+55%25%2C+1%29%27%2C%27hsla%28197%2C+72%25%2C+44%25%2C+1%29%27%2C%27hsla%2887%2C+73%25%2C+50%25%2C+1%29%27%2C%27hsla%28334%2C+73%25%2C+56%25%2C+1%29%27%2C%27hsla%28339%2C+76%25%2C+55%25%2C+1%29%27%2C%27hsla%28160%2C+72%25%2C+57%25%2C+1%29%27%2C%27hsla%28245%2C+74%25%2C+51%25%2C+1%29%27%2C%27hsla%28121%2C+69%25%2C+55%25%2C+1%29%27%2C%27hsla%28262%2C+78%25%2C+54%25%2C+1%29%27%2C%27hsla%28137%2C+81%25%2C+47%25%2C+1%29%27%2C%27hsla%2837%2C+81%25%2C+44%25%2C+1%29%27%2C%27hsla%28357%2C+73%25%2C+52%25%2C+1%29%27%2C%27hsla%28235%2C+70%25%2C+49%25%2C+1%29%27%2C%27hsla%28170%2C+72%25%2C+51%25%2C+1%29%27%2C%27hsla%284%2C+70%25%2C+44%25%2C+1%29%27%2C%27hsla%28192%2C+80%25%2C+46%25%2C+1%29%27%2C%27hsla%28332%2C+74%25%2C+54%25%2C+1%29%27%2C%27hsla%28209%2C+72%25%2C+51%25%2C+1%29%27%5D%2CborderWidth%3A1%7D%5D%7D%2Coptions%3A%7Bscales%3A%7Bx%3A%7Bticks%3A%7Bcolor%3A%27%23f0f6fc%27%2CmaxRotation%3A45%2CminRotation%3A45%7D%2Cgrid%3A%7Bdisplay%3Afalse%7D%7D%2Cy%3A%7Bmin%3A0%2Cmax%3A1%2Cticks%3A%7Bcolor%3A%27%23f0f6fc%27%2Cfont%3A%7Bsize%3A10%7D%7D%2Ctitle%3A%7Bdisplay%3Atrue%2Ctext%3A%27Mean+similarity%27%2Ccolor%3A%27%23f0f6fc%27%2Cfont%3A%7Bsize%3A14%7D%7D%2Cgrid%3A%7Bcolor%3A%27%23f0f6fc1a%27%7D%7D%7D%2Cplugins%3A%7Btitle%3A%7Bdisplay%3Atrue%2Ctext%3A%27Mean+similarity+to+the+GitHub+API%27%2Ccolor%3A%27%23f0f6fc%27%2Cfont%3A%7Bsize%3A20%7D%7D%2Clegend%3A%7Bdisplay%3Afalse%7D%2Cdatalabels%3A%7Banchor%3A%27end%27%2Calign%3A%27top%27%2Cformatter%3A%28value++++++++%29+%3D%3E+value.toFixed%283%29%2Ccolor%3A%27%23f0f6fc%27%2Cfont%3A%7Bsize%3A10%7D%7D%7D%7D%7D&w=900&h=400&ref=qc-js&bkg=transparent&f=svg&v=4#gh-dark-mode-only"><img alt="Mean similarity to the GitHub API" src="https://quickchart.io/chart?c=%7Btype%3A%27bar%27%2Cdata%3A%7Blabels%3A%5B%27marked-github%27%2C%27comrak%27%2C%27cmark-gfm%27%2C%27micromark%27%2C%27remark-rehype%27%2C%27marked%27%2C%27markdown-it%27%2C%27pulldown-cmark%27%2C%27md4w%27%2C%27markdown-rs%27%2C%27hoedown%27%2C%27showdown%27%2C%27commonmark%27%2C%27micro-down%27%2C%27markdown%27%2C%27simple-markdown%27%2C%27nano-markdown%27%2C%27snarkdown%27%5D%2Cdatasets%3A%5B%7Blabel%3A%27Mean+similarity%27%2Cdata%3A%5B0.9%2C0.871%2C0.867%2C0.864%2C0.863%2C0.854%2C0.849%2C0.838%2C0.834%2C0.809%2C0.793%2C0.791%2C0.756%2C0.689%2C0.648%2C0.631%2C0.621%2C0.613%5D%2CbackgroundColor%3A%5B%27hsla%28184%2C+74%25%2C+55%25%2C+0.7%29%27%2C%27hsla%28197%2C+72%25%2C+44%25%2C+0.7%29%27%2C%27hsla%2887%2C+73%25%2C+50%25%2C+0.7%29%27%2C%27hsla%28334%2C+73%25%2C+56%25%2C+0.7%29%27%2C%27hsla%28339%2C+76%25%2C+55%25%2C+0.7%29%27%2C%27hsla%28160%2C+72%25%2C+57%25%2C+0.7%29%27%2C%27hsla%28245%2C+74%25%2C+51%25%2C+0.7%29%27%2C%27hsla%28121%2C+69%25%2C+55%25%2C+0.7%29%27%2C%27hsla%28262%2C+78%25%2C+54%25%2C+0.7%29%27%2C%27hsla%28137%2C+81%25%2C+47%25%2C+0.7%29%27%2C%27hsla%2837%2C+81%25%2C+44%25%2C+0.7%29%27%2C%27hsla%28357%2C+73%25%2C+52%25%2C+0.7%29%27%2C%27hsla%28235%2C+70%25%2C+49%25%2C+0.7%29%27%2C%27hsla%28170%2C+72%25%2C+51%25%2C+0.7%29%27%2C%27hsla%284%2C+70%25%2C+44%25%2C+0.7%29%27%2C%27hsla%28192%2C+80%25%2C+46%25%2C+0.7%29%27%2C%27hsla%28332%2C+74%25%2C+54%25%2C+0.7%29%27%2C%27hsla%28209%2C+72%25%2C+51%25%2C+0.7%29%27%5D%2CborderColor%3A%5B%27hsla%28184%2C+74%25%2C+55%25%2C+1%29%27%2C%27hsla%28197%2C+72%25%2C+44%25%2C+1%29%27%2C%27hsla%2887%2C+73%25%2C+50%25%2C+1%29%27%2C%27hsla%28334%2C+73%25%2C+56%25%2C+1%29%27%2C%27hsla%28339%2C+76%25%2C+55%25%2C+1%29%27%2C%27hsla%28160%2C+72%25%2C+57%25%2C+1%29%27%2C%27hsla%28245%2C+74%25%2C+51%25%2C+1%29%27%2C%27hsla%28121%2C+69%25%2C+55%25%2C+1%29%27%2C%27hsla%28262%2C+78%25%2C+54%25%2C+1%29%27%2C%27hsla%28137%2C+81%25%2C+47%25%2C+1%29%27%2C%27hsla%2837%2C+81%25%2C+44%25%2C+1%29%27%2C%27hsla%28357%2C+73%25%2C+52%25%2C+1%29%27%2C%27hsla%28235%2C+70%25%2C+49%25%2C+1%29%27%2C%27hsla%28170%2C+72%25%2C+51%25%2C+1%29%27%2C%27hsla%284%2C+70%25%2C+44%25%2C+1%29%27%2C%27hsla%28192%2C+80%25%2C+46%25%2C+1%29%27%2C%27hsla%28332%2C+74%25%2C+54%25%2C+1%29%27%2C%27hsla%28209%2C+72%25%2C+51%25%2C+1%29%27%5D%2CborderWidth%3A1%7D%5D%7D%2Coptions%3A%7Bscales%3A%7Bx%3A%7Bticks%3A%7Bcolor%3A%27%23f0f6fc%27%2CmaxRotation%3A45%2CminRotation%3A45%7D%2Cgrid%3A%7Bdisplay%3Afalse%7D%7D%2Cy%3A%7Bmin%3A0%2Cmax%3A1%2Cticks%3A%7Bcolor%3A%27%23f0f6fc%27%2Cfont%3A%7Bsize%3A10%7D%7D%2Ctitle%3A%7Bdisplay%3Atrue%2Ctext%3A%27Mean+similarity%27%2Ccolor%3A%27%23f0f6fc%27%2Cfont%3A%7Bsize%3A14%7D%7D%2Cgrid%3A%7Bcolor%3A%27%23f0f6fc1a%27%7D%7D%7D%2Cplugins%3A%7Btitle%3A%7Bdisplay%3Atrue%2Ctext%3A%27Mean+similarity+to+the+GitHub+API%27%2Ccolor%3A%27%23f0f6fc%27%2Cfont%3A%7Bsize%3A20%7D%7D%2Clegend%3A%7Bdisplay%3Afalse%7D%2Cdatalabels%3A%7Banchor%3A%27end%27%2Calign%3A%27top%27%2Cformatter%3A%28value++++++++%29+%3D%3E+value.toFixed%283%29%2Ccolor%3A%27%23f0f6fc%27%2Cfont%3A%7Bsize%3A10%7D%7D%7D%7D%7D&w=900&h=400&ref=qc-js&bkg=transparent&f=svg&v=4"></a>
<!--/mdeval-->

Each renderer name links to its full diff against GitHub: every differing case, line by line (`expected/` in those diffs is GitHub's API output).

<!--mdeval block(accuracy.apiTable)-->
| Rank | Renderer | Mean similarity | Structural | Exact |
| - | - | - | - | - |
| 1 | [marked-github](results/diffs/marked-github.diff) | 0.900 | 49.1% | 3.6% |
| 2 | [comrak](results/diffs/comrak.diff) | 0.871 | 41.1% | 0.0% |
| 3 | [cmark-gfm](results/diffs/cmark-gfm.diff) | 0.867 | 40.2% | 0.0% |
| 4 | [micromark](results/diffs/micromark.diff) | 0.864 | 39.3% | 33.9% |
| 5 | [remark-rehype](results/diffs/remark-rehype.diff) | 0.863 | 38.4% | 35.7% |
| 6 | [marked](results/diffs/marked.diff) | 0.854 | 38.4% | 3.6% |
| 7 | [markdown-it](results/diffs/markdown-it.diff) | 0.849 | 35.7% | 6.3% |
| 8 | [pulldown-cmark](results/diffs/pulldown-cmark.diff) | 0.838 | 37.5% | 6.3% |
| 9 | [md4w](results/diffs/md4w.diff) | 0.834 | 33.0% | 0.0% |
| 10 | [markdown-rs](results/diffs/markdown-rs.diff) | 0.809 | 28.6% | 24.1% |
| 11 | [hoedown](results/diffs/hoedown.diff) | 0.793 | 29.5% | 0.0% |
| 12 | [showdown](results/diffs/showdown.diff) | 0.791 | 30.4% | 18.8% |
| 13 | [commonmark](results/diffs/commonmark.diff) | 0.756 | 35.7% | 0.0% |
| 14 | [micro-down](results/diffs/micro-down.diff) | 0.689 | 19.6% | 8.0% |
| 15 | [markdown](results/diffs/markdown.diff) | 0.648 | 18.8% | 5.4% |
| 16 | [simple-markdown](results/diffs/simple-markdown.diff) | 0.631 | 3.6% | 0.0% |
| 17 | [nano-markdown](results/diffs/nano-markdown.diff) | 0.621 | 14.3% | 3.6% |
| 18 | [snarkdown](results/diffs/snarkdown.diff) | 0.613 | 4.5% | 0.0% |
<!--/mdeval-->

<details>
<summary>Per-category mean similarity (all corpus categories)</summary>

<!--mdeval block(accuracy.apiByCategory)-->
| Rank | Renderer | comments | commonmark | edge | gfm | github | markdown-in-html |
| - | - | - | - | - | - | - | - |
| 1 | marked-github | 0.663 | 0.948 | 0.927 | 0.924 | 0.891 | 0.983 |
| 2 | comrak | 0.639 | 0.932 | 0.922 | 0.947 | 0.681 | 0.983 |
| 3 | cmark-gfm | 0.639 | 0.932 | 0.922 | 0.925 | 0.674 | 0.983 |
| 4 | micromark | 0.639 | 0.932 | 0.893 | 0.925 | 0.698 | 0.983 |
| 5 | remark-rehype | 0.639 | 0.932 | 0.893 | 0.919 | 0.698 | 0.983 |
| 6 | marked | 0.639 | 0.932 | 0.893 | 0.913 | 0.625 | 0.983 |
| 7 | markdown-it | 0.639 | 0.932 | 0.893 | 0.886 | 0.625 | 0.983 |
| 8 | pulldown-cmark | 0.639 | 0.932 | 0.893 | 0.814 | 0.642 | 0.983 |
| 9 | md4w | 0.605 | 0.899 | 0.908 | 0.886 | 0.611 | 0.958 |
| 10 | markdown-rs | 0.576 | 0.893 | 0.874 | 0.925 | 0.694 | 0.733 |
| 11 | hoedown | 0.554 | 0.901 | 0.843 | 0.787 | 0.663 | 0.877 |
| 12 | showdown | 0.571 | 0.929 | 0.823 | 0.783 | 0.652 | 0.833 |
| 13 | commonmark | 0.494 | 0.932 | 0.862 | 0.508 | 0.625 | 0.983 |
| 14 | micro-down | 0.426 | 0.831 | 0.794 | 0.660 | 0.569 | 0.681 |
| 15 | markdown | 0.407 | 0.854 | 0.769 | 0.516 | 0.609 | 0.535 |
| 16 | simple-markdown | 0.471 | 0.702 | 0.681 | 0.705 | 0.520 | 0.581 |
| 17 | nano-markdown | 0.357 | 0.772 | 0.752 | 0.481 | 0.622 | 0.605 |
| 18 | snarkdown | 0.404 | 0.755 | 0.695 | 0.452 | 0.493 | 0.759 |
<!--/mdeval-->

</details>

### vs official GFM spec (<!--mdeval accuracy.specTotal-->672<!--/mdeval--> examples)

Reference HTML from the cmark-gfm spec suite (unsanitized; no `rel="nofollow"`, no GitHub decorations). Columns after Exact are mean similarity on each GFM extension section.

<!--mdeval block(accuracy.specTable)-->
| Rank | Renderer | Mean similarity | Structural | Exact |
| - | - | - | - | - |
| 1 | remark-rehype | 0.993 | 97.3% | 81.0% |
| 2 | micromark | 0.992 | 96.7% | 87.2% |
| 3 | comrak | 0.988 | 95.4% | 0.3% |
| 4 | markdown-it | 0.988 | 94.6% | 4.6% |
| 5 | pulldown-cmark | 0.986 | 94.6% | 4.6% |
| 6 | cmark-gfm | 0.986 | 94.9% | 0.3% |
| 7 | marked | 0.982 | 93.5% | 3.7% |
| 8 | commonmark | 0.977 | 93.5% | 0.3% |
| 9 | marked-github | 0.977 | 90.0% | 8.8% |
| 10 | md4w | 0.960 | 87.4% | 0.3% |
| 11 | markdown-rs | 0.936 | 86.6% | 77.2% |
| 12 | hoedown | 0.821 | 55.5% | 0.3% |
| 13 | showdown | 0.805 | 47.3% | 33.0% |
| 14 | markdown | 0.735 | 41.1% | 23.1% |
| 15 | micro-down | 0.636 | 25.3% | 14.4% |
| 16 | nano-markdown | 0.586 | 21.0% | 8.9% |
| 17 | snarkdown | 0.503 | 3.6% | 2.1% |
| 18 | simple-markdown | 0.461 | 7.6% | 1.8% |
<!--/mdeval-->

<details>
<summary>Per-extension mean similarity (each GFM extension section)</summary>

<!--mdeval block(accuracy.specByExtension)-->
| Rank | Renderer | Tables | Task list items | Strikethrough | Autolinks | Disallowed Raw HTML |
| - | - | - | - | - | - | - |
| 1 | remark-rehype | 1.000 | 0.927 | 1.000 | 0.988 | 0.571 |
| 2 | micromark | 1.000 | 1.000 | 1.000 | 0.988 | 1.000 |
| 3 | comrak | 1.000 | 1.000 | 1.000 | 1.000 | 1.000 |
| 4 | markdown-it | 0.981 | 0.884 | 0.875 | 0.866 | 0.571 |
| 5 | pulldown-cmark | 0.971 | 1.000 | 1.000 | 0.605 | 0.571 |
| 6 | cmark-gfm | 1.000 | 1.000 | 1.000 | 1.000 | 1.000 |
| 7 | marked | 1.000 | 1.000 | 1.000 | 1.000 | 0.571 |
| 8 | commonmark | 0.365 | 0.533 | 0.808 | 0.605 | 0.571 |
| 9 | marked-github | 1.000 | 1.000 | 1.000 | 0.956 | 0.571 |
| 10 | md4w | 0.888 | 0.850 | 1.000 | 0.807 | 0.571 |
| 11 | markdown-rs | 1.000 | 1.000 | 1.000 | 0.988 | 0.579 |
| 12 | hoedown | 0.885 | 0.533 | 1.000 | 0.990 | 0.571 |
| 13 | showdown | 0.757 | 0.864 | 1.000 | 0.907 | 0.571 |
| 14 | markdown | 0.356 | 0.533 | 0.808 | 0.594 | 0.550 |
| 15 | micro-down | 0.552 | 0.533 | 0.667 | 0.597 | 0.550 |
| 16 | nano-markdown | 0.319 | 0.533 | 1.000 | 0.610 | 0.571 |
| 17 | snarkdown | 0.338 | 0.458 | 0.436 | 0.273 | 0.550 |
| 18 | simple-markdown | 0.757 | 0.533 | 0.603 | 0.229 | 0.429 |
<!--/mdeval-->

</details>

## Speed

Single mixed workload: the entire <!--mdeval speed.corpusKb-->6.4<!--/mdeval--> KB fixture corpus rendered per op (`mitata`, <!--mdeval speed.context-->node 26.13.0, Apple M2 Max<!--/mdeval-->).

> [!NOTE]
> Throughput is a single-machine snapshot from one run, so treat the figures as relative, not absolute. `hoedown` and `pulldown-cmark` sit within run-to-run noise of each other, so the top spot can swap between runs.

<!--mdeval block(speed.table)-->
| Rank | Renderer | Avg / render | Throughput | Relative |
| - | - | - | - | - |
| 1 | pulldown-cmark | 0.052 ms | 19,252 ops/s | 1.00× (fastest) |
| 2 | hoedown | 0.054 ms | 18,624 ops/s | 1.03× slower |
| 3 | md4w | 0.065 ms | 15,427 ops/s | 1.25× slower |
| 4 | nano-markdown | 0.138 ms | 7,264 ops/s | 2.65× slower |
| 5 | comrak | 0.181 ms | 5,528 ops/s | 3.48× slower |
| 6 | cmark-gfm | 0.189 ms | 5,294 ops/s | 3.64× slower |
| 7 | snarkdown | 0.246 ms | 4,062 ops/s | 4.74× slower |
| 8 | commonmark | 0.266 ms | 3,761 ops/s | 5.12× slower |
| 9 | marked | 0.437 ms | 2,288 ops/s | 8.41× slower |
| 10 | markdown-it | 0.459 ms | 2,180 ops/s | 8.83× slower |
| 11 | micro-down | 0.471 ms | 2,123 ops/s | 9.07× slower |
| 12 | markdown | 0.787 ms | 1,271 ops/s | 15.15× slower |
| 13 | simple-markdown | 1.116 ms | 896 ops/s | 21.49× slower |
| 14 | markdown-rs | 1.139 ms | 878 ops/s | 21.93× slower |
| 15 | marked-github | 1.140 ms | 877 ops/s | 21.94× slower |
| 16 | showdown | 2.110 ms | 474 ops/s | 40.62× slower |
| 17 | micromark | 5.623 ms | 178 ops/s | 108.26× slower |
| 18 | remark-rehype | 6.944 ms | 144 ops/s | 133.68× slower |
<!--/mdeval-->

## Verdict

### Accuracy

- **Closest to GitHub (API set):** <!--mdeval code(accuracy.summary.apiWinner)-->`marked-github`<!--/mdeval-->, mean similarity <!--mdeval accuracy.summary.apiWinnerSimilarity-->0.900<!--/mdeval-->, structural match <!--mdeval accuracy.summary.apiWinnerStructural-->49.1%<!--/mdeval-->.
- **Closest to the GFM spec:** <!--mdeval code(accuracy.summary.specWinner)-->`remark-rehype`<!--/mdeval-->, mean similarity <!--mdeval accuracy.summary.specWinnerSimilarity-->0.993<!--/mdeval-->.
- The composed **`marked-github`** pipeline (marked + highlight.js + GitHub alerts + footnotes + emoji + `rel="nofollow"`) tops the API set: adding GitHub's post-processing closes far more of the gap than any single engine can. Among raw engines, the reference-grade ones (<!--mdeval specLeaders-->`micromark`, `remark-rehype`, `comrak`, and `cmark-gfm`<!--/mdeval-->) cluster at the top and lead the GFM-spec set.
- On the spec set (pure GFM correctness, no GitHub chrome), those engines reach ≈0.99 mean similarity to the reference. `commonmark` collapses on tables/task lists (no GFM), and the tiny parsers (`snarkdown`, `nano-markdown`, `simple-markdown`) and `showdown` diverge the most.

### Speed

- **Fastest:** <!--mdeval fastestLabel-->[`pulldown-cmark`](https://github.com/raphlinus/pulldown-cmark)<!--/mdeval-->. **Slowest:** <!--mdeval code(speed.summary.slowest)-->`remark-rehype`<!--/mdeval-->.
- **Native engines lead throughput**: the directly-bound Rust crates (`pulldown-cmark`, `comrak`), native C (`hoedown`, `cmark-gfm`), and the [md4c](https://github.com/mity/md4c) WASM build `md4w`. The unified/micromark pipeline (`micromark`, `remark-rehype`) is slowest (trading speed for correctness), and `marked-github` pays for running syntax highlighting.
- **`comrak` is a strong all-rounder:** reference-grade accuracy (matching `cmark-gfm` on every GFM-spec extension) at native Rust speed.

### Why no renderer is byte-identical to the API

The residual gap to the GitHub API is almost entirely GitHub **post-processing that lives outside any markdown renderer**:

- `rel="nofollow"` added to every link.
- Server-side **syntax highlighting** of fenced code (`<span class="pl-*">`).
- **Image proxying** through `camo.githubusercontent.com` + wrapping links.
- **Alerts** (`> [!NOTE]`) rendered with injected octicon SVGs.
- **`@mention`** hovercard links and **emoji** shortcode → Unicode substitution.
- Task-list ARIA attributes (`aria-label`, `id`, `class="task-list-item-checkbox"`).
- HTML sanitization (e.g. stripping `class` from raw `<div>`s) and the tagfilter.
- HTML **comments stripped** as raw HTML, but kept literal inside code spans/blocks (with `class="notranslate"`), split by `|` in tables, and *unclosed* comments escaped as text. This `comments` category is the hardest: all renderers manage only 1/15 structural matches.

For pure **GFM correctness**, <!--mdeval specLeaders-->`micromark`, `remark-rehype`, `comrak`, and `cmark-gfm`<!--/mdeval--> are effectively exact. To *visually* reproduce GitHub, any of them still needs a post-processing layer (highlighter, link/image rewriting, alert + emoji plugins), which is exactly what `marked-github` demonstrates.

### Landscape notes

The <!--mdeval renderers.length-->18<!--/mdeval--> renderers span pure-JS parsers, official Rust crates bound directly via [N-API](https://nodejs.org/api/n-api.html) (`pulldown-cmark`, `comrak`, `markdown-rs`), native C bindings (`cmark-gfm`; `hoedown` via a hand-written N-API binding since its bundled V8 binding no longer compiles on Node 24), a WASM build of md4c (`md4w`), and a composed GitHub-emulation pipeline. Findings from widening the search:

- There is **no maintained drop-in "GitHub renderer" package**: `hubdown` does only emoji + slugs (no GFM), and `marky-markdown` is deprecated with a native dep that fails to build. You compose one.
- **Old native bindings don't build on modern Node**: `hoedown`/`sundown`-era addons use V8 APIs removed since ~2016; a minimal N-API shim over their intact C engine is the workaround.
- **Tiny parsers** (`snarkdown`, `nano-markdown`, `micro-down`, `simple-markdown`, `markdown`) implement little or no GFM, so they work as size baselines but aren't GitHub-faithful.
