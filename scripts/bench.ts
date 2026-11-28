import fs from 'node:fs/promises';
import os from 'node:os';

import { bench, run, do_not_optimize } from 'mitata';

import { renderers } from '../lib/renderers/index.ts';
import { loadCases } from '../lib/corpus.ts';
import { speedResultsUrl, type SpeedResults } from '../lib/report/speed.ts';

/**
 * Benchmarks each renderer on one realistic, mixed workload: the whole case
 * corpus joined into one document (headings, lists, tables, code, task lists,
 * blockquotes, raw HTML, etc.). Writes results/speed.json, which the README
 * reads. Run via `pnpm bench`; `pnpm report` never benchmarks, so regenerating
 * the README is deterministic.
 */

const cases = await loadCases();
const corpus = cases
	.map(caseItem => caseItem.markdown)
	.join('\n\n');

for (const renderer of renderers) {
	bench(renderer.name, () => {
		do_not_optimize(renderer.render(corpus));
	});
}

// Other processes competing for the CPU inflate means unevenly: a run at load
// average 18 on 12 cores reported markdown-rs at 9.3 ms instead of 1.2 ms.
const [loadAverage] = os.loadavg();
if (loadAverage > os.availableParallelism() / 2) {
	console.warn(`Warning: load average is ${loadAverage.toFixed(1)}. Other processes can distort the results; rerun when the machine is idle.`);
}

console.log(`Benchmarking ${renderers.length} renderers...`);
const result = await run({ format: 'quiet' });

const statsByName = new Map(result.benchmarks.map((benchmark) => {
	const stats = benchmark.runs[0]?.stats;
	if (!stats) {
		throw new Error(`mitata returned no stats for ${benchmark.alias}`);
	}
	return [benchmark.alias, stats];
}));

const results: SpeedResults = {
	environment: {
		node: process.versions.node,
		platform: process.platform,
		arch: process.arch,
		cpu: os.cpus()[0]?.model ?? 'unknown',
	},
	corpus: {
		cases: cases.length,
		bytes: Buffer.byteLength(corpus, 'utf8'),
	},
	renderers: renderers
		.map((renderer) => {
			const stats = statsByName.get(renderer.name)!;
			return {
				name: renderer.name,
				version: renderer.version,
				// mitata times fast functions in batches, so count calls, not samples.
				calls: stats.ticks,
				avgNs: Math.round(stats.avg),
				p50Ns: Math.round(stats.p50),
				p99Ns: Math.round(stats.p99),
				minNs: Math.round(stats.min),
				maxNs: Math.round(stats.max),
			};
		})
		.sort((a, b) => a.avgNs - b.avgNs),
};

await fs.writeFile(speedResultsUrl, `${JSON.stringify(results, null, '\t')}\n`);
console.log('Wrote results/speed.json');
