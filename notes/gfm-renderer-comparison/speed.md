# Speed results

The README's speed section is not measured during the README build. `pnpm bench` ([scripts/bench.ts](../../scripts/bench.ts)) runs the benchmark and writes [results/speed.json](../../results/speed.json). `pnpm report` only reads that file ([lib/report/speed.ts](../../lib/report/speed.ts)). The verdict names every renderer within 5% of the fastest mean as "fastest", and every renderer within 5% of the slowest mean as "slowest".

## Why the benchmark left the README build

Decision: separate the benchmark from `pnpm report`, so that regenerating the README is deterministic.

Before this change, the README's top mdeval block called `computeSpeed()`, which ran mitata on every `pnpm report`. Two consequences:

- `mdeval --check README.md` could never pass reliably, because each check run produced new timings.
- Every change that regenerated the README, such as adding a case, also committed unrelated timing changes.

Now `pnpm check` runs `mdeval --check README.md`, and it passes on repeated runs as long as `speed.json` does not change.

`computeSpeed()` throws when `speed.json` does not list every current renderer at its current package version, so the README cannot show figures for a removed renderer or an older package version. The guard does not see adapter changes, such as a new option or plugin, because those keep the same name and version. Adding a case does not require a new benchmark: the README shows the corpus size from `speed.json`, which describes the corpus that was measured.

## Measured noise

All runs: one workload (every case joined into one 6.5 KB document), mitata 1.0.34, Node 26.13.0, Apple M2 Max (12 cores), hoedown 0.4.1, pulldown-cmark 0.13.4. Verified Sat Nov 28 2026.

| Run | 1-minute load average | hoedown mean | pulldown-cmark mean | Faster |
| - | - | - | - | - |
| README on `main` before this change | not recorded | 0.053 ms | 0.054 ms | hoedown, by 1% |
| `pnpm bench`, 23:20 JST | 12.1 | 0.057 ms | 0.058 ms | hoedown |
| `pnpm bench`, 23:34 JST | 4.3 to 4.7 | 0.056 ms | 0.054 ms | pulldown-cmark |
| `pnpm bench`, 23:35 JST (committed) | 3.6 to 3.9 | 0.056 ms | 0.054 ms | pulldown-cmark, by 4% |

The two fastest renderers are 1-4% apart, and their order changes between runs on the same machine. A single "fastest" name is therefore not a stable result, so the README lists them together.

### A loaded machine distorts results unevenly

A `pnpm bench` run at load average 18 (other build processes on the same machine) reported `markdown-rs` at 9.279 ms mean, 4.479 ms median, and 49.135 ms p99, which ranked it slowest. A run that benchmarked only `markdown-rs`, `markdown`, and `remark-rehype` a few minutes later gave `markdown-rs` 1.203 ms mean and 1.184 ms median. The committed run gives 1.204 ms. The load moved one renderer by 7.7x while its neighbors moved much less, so a loaded run can change the ranking and the "slowest" name.

Mitigation: `scripts/bench.ts` prints a warning when the 1-minute load average is above half of `os.availableParallelism()`. Rerun on an idle machine when it warns.

### mitata batches the fastest renderers

mitata times a function in batches of 4,096 calls when one warmup call takes at most 65,536 ns. Each sample is then the batch mean. In the published [mitata 1.0.34 `src/lib.mjs`](https://unpkg.com/mitata@1.0.34/src/lib.mjs), the defaults are `k_batch_threshold = 65536` and `k_batch_samples = 4096`, and the check is `if (batch = (t1 - t0) <= opts.batch_threshold) break;`. The upstream repository has no `v1.0.34` tag.

hoedown and pulldown-cmark take about 54-56 µs per call, close to that threshold, so one run can be batched and the next not. One run reported 12 samples for pulldown-cmark and 12,427 for hoedown. For that reason, `speed.json` records `calls` (mitata's `ticks`, the number of calls measured) instead of the sample count. The mean is comparable in both modes.

## The 5% tie rule

Decision: treat renderers whose means are within 5% (`tiePercent` in [lib/report/speed.ts](../../lib/report/speed.ts)) of the fastest or slowest mean as tied. The observed swaps were 1-4% apart, and 5% covers them with a small margin. The next renderer after the top two (md4w, 0.066 ms in the committed run) is 24% slower than the fastest (66,438 ns against pulldown-cmark's 53,519 ns), so the rule does not merge clearly different results.

The table still ranks every renderer by its mean and shows the exact ratio. Only the verdict text groups renderers.

## When to revisit

- Repeated idle runs swap neighbors that are more than 5% apart: increase `tieRatio`, or report the median of several runs.
- The benchmark moves to dedicated or CI hardware with lower noise: a smaller ratio could separate the top two.
- A renderer upgrade changes the top or bottom group: `pnpm bench` is required anyway, because `computeSpeed()` rejects a version mismatch.
- An adapter's options or plugins change: its figures in `speed.json` are stale even though `computeSpeed()` accepts them, so run `pnpm bench`.
- mitata changes its batching defaults or the stats it reports: recheck the `calls` field in `scripts/bench.ts`.
